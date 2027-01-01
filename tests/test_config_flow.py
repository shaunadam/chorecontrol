"""Setting up, and changing who's in the family."""

from __future__ import annotations

import pytest
from homeassistant.config_entries import SOURCE_USER
from homeassistant.data_entry_flow import FlowResultType

from custom_components.chorecontrol.const import DOMAIN


async def begin(hass, user):
    return await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER, "user_id": user.id}
    )


async def test_first_time_setup(hass, users):
    alex, wall = users["alex"], users["wall"]
    flow = await begin(hass, alex)
    assert flow["type"] is FlowResultType.FORM and not flow["errors"]
    login = next(k for k in flow["data_schema"].schema if k == "login")
    assert login.description["suggested_value"] == alex.id

    async def submit(**data):
        return await hass.config_entries.flow.async_configure(flow["flow_id"], data)

    good = {"parent": "Alex", "login": alex.id, "kids": ["Emma", " Jack "]}
    for bad, field in (
        ({"parent": " "}, "parent"),
        ({"kids": [" "]}, "kids"),
        ({"screens": [alex.id]}, "screens"),
    ):
        assert field in (await submit(**{**good, **bad}))["errors"]
    done = await submit(**good, screens=[wall.id])
    assert done["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    entry = done["result"]
    hub = entry.runtime_data
    assert [k["name"] for k in hub.data.kids.values()] == ["Emma", "Jack"]
    assert {a.role for a in hub.data.logins.values()} == {"parent", "screen"}
    assert entry.data == {}  # names live in one place, the database

    assert (await begin(hass, alex))["reason"] == "single_instance_allowed"

    # Removed and added again: the family is still there.
    await hass.config_entries.async_remove(entry.entry_id)
    flow = await begin(hass, alex)
    assert flow["step_id"] == "existing"
    done = await hass.config_entries.flow.async_configure(flow["flow_id"], {})
    await hass.async_block_till_done()
    assert len(done["result"].runtime_data.data.kids) == 2


async def choose(home, step):
    flow = await home.hass.config_entries.options.async_init(home.entry.entry_id)
    return await home.hass.config_entries.options.async_configure(
        flow["flow_id"], {"next_step_id": step}
    )


async def submit(home, flow, data):
    done = await home.hass.config_entries.options.async_configure(flow["flow_id"], data)
    await home.hass.async_block_till_done()
    return done


async def test_adding_people(home):
    flow = await choose(home, "add_kid")
    # Emma's login is taken, so this is refused and explained.
    data = {"name": "Sam", "ha_user_id": home.users["emma"].id, "points": 40}
    flow = await submit(home, flow, data)
    assert "already belongs" in flow["description_placeholders"]["problem"]
    flow = await submit(home, flow, {"name": "Sam", "points": 40})
    assert flow["type"] is FlowResultType.CREATE_ENTRY
    assert home.points("sam") == 40

    flow = await choose(home, "add_parent")
    await submit(home, flow, {"name": "Bob", "ha_user_id": home.users["bob"].id})
    await home.act("bob", "adjust_points", kid="Sam", points=1, reason="Hi")


@pytest.mark.parametrize("remove", [False, True])
async def test_changing_or_removing_someone(home, remove):
    flow = await choose(home, "person")
    flow = await submit(home, flow, {"person": "2"})
    assert flow["step_id"] == "edit"
    await submit(home, flow, {"name": "Em", "remove": remove})
    kids = [k["name"] for k in home.hub.data.kids.values()]
    assert kids == (["Jack"] if remove else ["Em", "Jack"])
    assert home.users["emma"].id not in home.hub.data.logins  # left blank, so unlinked


async def test_shared_screens(home):
    flow = await choose(home, "screens")
    flow = await submit(home, flow, {"screens": [home.users["alex"].id]})
    assert flow["errors"]
    await submit(home, flow, {"screens": [home.users["bob"].id]})
    roles = {k: a.role for k, a in home.hub.data.logins.items()}
    assert roles[home.users["bob"].id] == "screen" and home.users["wall"].id not in roles
