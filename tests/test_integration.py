"""Everything phase 2 promised, through Home Assistant's own front doors."""

from __future__ import annotations

import json
import shutil
import tarfile
from pathlib import Path

import pytest
import yaml
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component

from custom_components.chorecontrol import actions, backup, websocket
from custom_components.chorecontrol.const import DATABASE, DOMAIN
from custom_components.chorecontrol.core import Service, Store
from custom_components.chorecontrol.sensor import FAMILY, KID

HERE = Path(actions.__file__).parent


async def test_the_whole_cycle_from_developer_tools(home):
    await home.act("alex", "create_chore", name="Dishes", points=30, who="anyone")
    await home.act("alex", "create_reward", name="Ice cream", cost=20)
    assert home.state("sensor.chorecontrol_up_for_grabs") == "1"
    await home.act("wall", "done", chore="Dishes", kids=["Emma"])
    assert home.state("sensor.chorecontrol_chores_to_check") == "1"
    assert home.state("sensor.emma_waiting_for_approval") == "1"
    await home.act("alex", "approve")
    assert home.points("emma") == 30
    await home.act("emma", "redeem", reward="Ice cream")
    assert home.points("emma") == 10
    assert home.state("sensor.chorecontrol_rewards_to_ok") == "1"
    did = await home.act("alex", "approve_reward")
    await home.act("alex", "undo", action_id=did["action"])
    await home.act("alex", "decline_reward", reward="Ice cream")
    assert home.points("emma") == 30


REFUSED = [
    ("create_chore", {"name": "Free", "points": 999}),
    ("create_reward", {"name": "Pony", "cost": 0}),
    ("approve", {}),
    ("redo", {"chore": "Bed"}),
    ("skip", {"chore": "Bed", "kid": "Jack"}),
    ("approve_reward", {}),
    ("decline_reward", {"reward": "Sweet"}),
    ("adjust_points", {"kid": "Emma", "points": 999, "reason": "Please"}),
]


@pytest.mark.parametrize("who", ["wall", "emma", "bob"])
async def test_only_parents_can_do_what_parents_do(home, who):
    await home.act("alex", "create_chore", name="Bed", points=5)
    await home.act("alex", "create_reward", name="Sweet", cost=1)
    await home.act("wall", "done", chore="Bed", kids=["Emma"])
    before = await home.hub.async_read(home.hub.store.export)
    for action, data in REFUSED:
        with pytest.raises(ServiceValidationError, match=r"Only a parent|isn't linked"):
            await home.act(who, action, **data)
    assert await home.hub.async_read(home.hub.store.export) == before
    assert {a for a, _ in REFUSED} == set(actions.ACTIONS) - {"done", "redeem", "undo"}


async def test_the_wall_is_refused_every_parent_command_too(home):
    await home.act("alex", "create_chore", name="Bed", points=5)
    did = await home.act("wall", "done", chore="Bed", kids=["Emma"])
    turn = {"chore_id": 1, "period": "2027-01-04", "slot": 3}
    messages = {
        "approve": {"turn_ids": [did["turn"]]},
        "thank": {"turn_id": did["turn"], "words": "Hi"},
        "redo": {"turn_id": did["turn"]},
        "skip": turn,
        "hand_over": {**turn, "kid": 2},
        "approve_rewards": {"redemption_ids": [1]},
        "decline_reward": {"redemption_id": 1},
        "adjust": {"kid": 2, "delta": 999, "reason": "Please"},
        "save_member": {"name": "Me", "role": "parent"},
        "archive_member": {"member_id": 1},
        "set_screens": {"ha_user_ids": []},
        "set_reminder": {"at": "17:30"},
        "save_chore": {"name": "Free"},
        "archive_chore": {"chore_id": 1},
        "pause_chore": {"chore_id": 1},
        "resume_chore": {"chore_id": 1},
        "save_reward": {"name": "Pony", "cost": 0},
        "archive_reward": {"reward_id": 1},
        "add_holiday": {"first": "2027-01-05", "last": "2027-01-06"},
        "end_holiday": {"holiday_id": 1},
        "load": {"data": {}},
        "household": {},
        "export": {},
    }
    kids_can = {"done", "undo", "undo_done", "ask", "set_goal"}
    assert set(messages) - {"household", "export"} == set(websocket.ACTIONS) - kids_can
    before = await home.hub.async_read(home.hub.store.export)
    for who in ("wall", "emma", "bob"):
        client = await home.socket(who)
        for command, data in messages.items():
            await client.send(command, **data)
            reply = await client.read()
            assert reply["error"]["code"] == "not_allowed", (who, command, reply)
    assert await home.hub.async_read(home.hub.store.export) == before


async def test_screens_update_live_and_the_wall_sees_less(home):
    await home.act("alex", "create_chore", name="Bed", points=5)
    wall, alex = await home.socket("wall"), await home.socket("alex")
    boards = []
    for client in (wall, alex):
        await client.send("subscribe")
        assert (await client.read())["success"]
        boards.append((await client.read())["event"])
    assert boards[0]["me"]["role"] == "screen" and boards[1]["me"]["role"] == "parent"
    assert "chores_to_check" in boards[1]["board"] and "chores_to_check" not in boards[0]["board"]

    emma = boards[0]["board"]["kids"][0]
    turn = {k: emma["todo"][0][k] for k in ("chore_id", "period", "slot")}
    await wall.send("done", **turn, kids=[emma["id"]])
    replies = [await wall.read(), await wall.read()]
    assert {r["type"] for r in replies} == {"event", "result"}
    seen = (await alex.read())["event"]["board"]
    assert [c["name"] for c in seen["chores_to_check"]] == ["Bed"]

    await wall.send("undo")
    await wall.read()
    assert (await alex.read())["event"]["board"]["chores_to_check"] == []


async def test_a_login_that_isnt_in_the_family_sees_nothing(home):
    client = await home.socket("bob")
    for command in ("subscribe", "rewards", "upcoming"):
        await client.send(command)
        assert (await client.read())["error"]["code"] == "not_allowed"


async def test_a_login_removed_while_watching_is_cut_off(home):
    client = await home.socket("wall")
    await client.send("subscribe")
    await client.read()
    await client.read()
    await home.hub.async_act(None, home.hub.service.set_screens, [])
    event = (await client.read())["event"]
    assert event["me"] is None and event["board"] is None


async def test_parents_can_read_and_change_everything_over_the_socket(home):
    client = await home.socket("alex")

    async def ask(command, **data):
        await client.send(command, **data)
        reply = await client.read()
        assert reply["success"], reply
        return reply["result"]

    weekly = {"kind": "repeat", "start": "2027-01-04", "unit": "week", "weekdays": [3]}
    dates = await ask("preview", schedule=weekly, who="turns", kids=[3, 2])
    assert dates[:2] == [{"due": "2027-01-07", "kids": [3]}, {"due": "2027-01-14", "kids": [2]}]
    await ask("save_chore", name="Trash", who="turns", kids=[3, 2], points=5, schedule=weekly)
    assert [u["due"] for u in await ask("upcoming")] == ["2027-01-07"]
    household = await ask("household")
    assert [c["name"] for c in household["chores"]] == ["Trash"]
    assert {u["name"] for u in household["logins"]} >= {"alex", "emma", "wall", "bob"}
    await ask("add_holiday", first="2027-01-05", last="2027-01-09")
    assert await ask("upcoming") == []
    saved = await ask("export")
    await ask("archive_chore", chore_id=1)
    await ask("load", data=saved)
    assert [c["archived"] for c in (await ask("household"))["chores"]] == [False]
    await client.send("save_chore", chore_id=1, schedule={"kind": "sometimes"})
    assert (await client.read())["error"]["code"] == "invalid"


async def test_midnight_and_time_away(home):
    await home.act("alex", "create_chore", name="Bed", points=5, late=0)
    await home.act("alex", "create_chore", name="Bins", points=5, late=2, every=7, kids=["Emma"])
    assert home.state("sensor.emma_due_today") == "2"
    await home.act("wall", "done", chore="Bed", kids=["Emma"])
    await home.go_to(2027, 1, 5, 0, 0, 2)
    assert home.state("sensor.emma_due_today") == "1"  # a fresh Bed
    assert home.state("sensor.emma_overdue") == "1"
    assert len(home.hub.data.board["slipped"]) == 1  # Jack's Bed

    await home.hass.config_entries.async_unload(home.entry.entry_id)
    await home.go_to(2027, 1, 15, 9)
    await home.hass.config_entries.async_setup(home.entry.entry_id)
    await home.hass.async_block_till_done()
    missed = await home.hub.async_read(home.hub.store.turns, "state = 'missed'")
    assert len(missed) == 1 + 10 * 2 + 2  # each Bed once a day, and both weeks' Bins
    assert home.state("sensor.emma_due_today") == "1"


async def todo(home, who, entity, item, status):
    await home.hass.services.async_call(
        "todo",
        "update_item",
        {"item": item, "status": status},
        target={"entity_id": entity},
        blocking=True,
        context=Context(user_id=home.users[who].id),
    )
    await home.hass.async_block_till_done()


async def items(home, entity):
    found = await home.hass.services.async_call(
        "todo", "get_items", target={"entity_id": entity}, blocking=True, return_response=True
    )
    return {i["summary"]: i["status"] for i in found[entity]["items"]}


async def test_ticking_a_todo_list(home):
    await home.act("alex", "create_chore", name="Bed", points=5)
    await home.act("alex", "create_chore", name="Dishes", points=5, who="anyone")
    emma, jack, grabs = "todo.emma_chores", "todo.jack_chores", "todo.chorecontrol_up_for_grabs"
    await todo(home, "wall", emma, "Bed", "completed")
    assert await items(home, emma) == {"Bed": "completed"}
    with pytest.raises(ServiceValidationError, match="only do that for yourself"):
        await todo(home, "emma", jack, "Bed", "completed")
    with pytest.raises(ServiceValidationError, match="isn't linked"):
        await todo(home, "bob", jack, "Bed", "completed")
    with pytest.raises(ServiceValidationError, match="say who did it"):
        await todo(home, "wall", grabs, "Dishes", "completed")
    await todo(home, "emma", grabs, "Dishes", "completed")
    assert await items(home, grabs) == {}
    assert home.state("sensor.chorecontrol_chores_to_check") == "2"
    await todo(home, "wall", emma, "Bed", "needs_action")
    assert home.state("sensor.chorecontrol_chores_to_check") == "1"
    assert home.state("binary_sensor.emma_all_done") == "off"


async def test_calendar(home):
    await home.act("alex", "create_chore", name="Bed", points=5)
    await home.act("alex", "create_chore", name="Trash", points=5, who="turns", weekdays=["thu"])
    found = await home.hass.services.async_call(
        "calendar",
        "get_events",
        {"start_date_time": "2027-01-01 00:00:00", "end_date_time": "2027-01-15 00:00:00"},
        target={"entity_id": "calendar.chorecontrol_calendar"},
        blocking=True,
        return_response=True,
    )
    events = found["calendar.chorecontrol_calendar"]["events"]
    assert [(e["start"], e["summary"]) for e in events] == [
        ("2027-01-07", "Trash (Emma)"),
        ("2027-01-14", "Trash (Jack)"),
    ]
    state = home.hass.states.get("calendar.chorecontrol_calendar")
    assert state.attributes["message"] == "Trash (Emma)"


async def test_activity_for_automations(home):
    await home.act("alex", "create_chore", name="Garage", points=20, who="together")
    await home.act("wall", "done", chore="garage", kids=["Emma", "Jack"])
    seen = home.hass.states.get("event.chorecontrol_activity").attributes
    assert (seen["event_type"], seen["names"], seen["kids"]) == (
        "done",
        ["Garage"],
        ["Emma", "Jack"],
    )
    await home.act("alex", "approve", thanks="Great team")
    seen = home.hass.states.get("event.chorecontrol_activity").attributes
    assert (seen["event_type"], seen["by"]) == ("approved", "Alex")


async def test_automations_count_as_home_assistant(home):
    await home.act(None, "adjust_points", kid="Emma", points=5, reason="Automation")
    assert home.points("emma") == 5


async def test_names_change_but_ids_dont(home):
    registry, devices = er.async_get(home.hass), dr.async_get(home.hass)
    before = {e.entity_id: e.unique_id for e in registry.entities.values() if e.platform == DOMAIN}
    hub = home.hub
    await hub.async_act(None, hub.service.save_member, 2, name="Em")
    await home.hass.async_block_till_done()
    after = {e.entity_id: e.unique_id for e in registry.entities.values() if e.platform == DOMAIN}
    assert after == before
    assert (
        devices.async_get_device_by_identifier((DOMAIN, "kid_2"), home.entry.entry_id).name == "Em"
    )

    await hub.async_act(None, hub.service.save_member, name="Sam", role="kid", points=40)
    await home.hass.async_block_till_done()
    assert home.points("sam") == 40
    await hub.async_act(None, hub.service.archive_member, 2)
    await home.hass.async_block_till_done()
    assert devices.async_get_device_by_identifier((DOMAIN, "kid_2"), home.entry.entry_id) is None
    assert home.hass.states.get("sensor.emma_points") is None


async def test_trouble_shows_as_unavailable_not_zero(home, monkeypatch):
    def broken(*_):
        raise OSError("disk gone")

    with monkeypatch.context() as patch:
        patch.setattr(Service, "board", broken)
        await home.hub.async_refresh()
        assert home.state("sensor.emma_points") == "unavailable"
    home.hass.data["test_problems"].clear()  # that one was meant
    await home.hub.async_refresh()
    assert home.state("sensor.emma_points") == "0"


async def test_backup_during_use_restores(home, tmp_path):
    config, copy = Path(home.hass.config.path(DATABASE)), tmp_path / "restored.db"
    await home.act("alex", "adjust_points", kid="Emma", points=7, reason="Before")
    await backup.async_pre_backup(home.hass)
    shutil.copy(config, copy)
    await home.act("alex", "adjust_points", kid="Emma", points=1, reason="During")
    shutil.copy(f"{config}-wal", f"{copy}-wal")
    await backup.async_post_backup(home.hass)
    await home.act("alex", "adjust_points", kid="Emma", points=1, reason="After")
    store = Store(copy)
    assert store.one("PRAGMA integrity_check") == "ok"
    assert store.balances()[2] in (7, 8)
    store.close()


async def test_home_assistants_own_backup_restores(home, tmp_path):
    """Its backup manager must call our hooks, and its archive must open."""
    assert await async_setup_component(home.hass, "backup", {})
    await home.hass.async_block_till_done()
    froze = []
    real = home.hub.store.freeze
    home.hub.store.freeze = lambda: (froze.append(1), real())
    await home.act("alex", "adjust_points", kid="Emma", points=7, reason="Before")
    with home.clock.real():
        await home.hass.services.async_call("backup", "create", blocking=True)
        await home.hass.async_block_till_done(wait_background_tasks=True)
    assert froze
    (archive,) = Path(home.hass.config.path("backups")).glob("*.tar")
    with tarfile.open(archive) as outer:
        inner = next(m for m in outer.getmembers() if "homeassistant" in m.name)
        with tarfile.open(fileobj=outer.extractfile(inner), mode="r:*") as files:
            found = [m for m in files.getmembers() if Path(m.name).name.startswith(DATABASE)]
            for member in found:
                member.name = Path(member.name).name
            (tmp_path / "restored").mkdir()
            files.extractall(tmp_path / "restored", found, filter="data")
    store = Store(tmp_path / "restored" / DATABASE)
    assert store.balances()[2] == 7
    store.close()


async def test_a_database_from_the_future_is_left_alone(home):
    await home.hass.config_entries.async_unload(home.entry.entry_id)
    store = Store(home.hass.config.path(DATABASE))
    store.run("PRAGMA user_version = 99")
    store.close()
    await home.hass.config_entries.async_setup(home.entry.entry_id)
    assert home.entry.state is ConfigEntryState.SETUP_ERROR
    assert "newer version" in home.entry.reason
    home.hass.data["test_problems"].clear()  # it's meant to say so


async def test_nothing_works_once_its_stopped(home):
    client = await home.socket("alex")
    await home.hass.config_entries.async_unload(home.entry.entry_id)
    with pytest.raises(ServiceValidationError, match="isn't running"):
        await home.act("alex", "approve")
    await client.send("household")
    assert not (await client.read())["success"]


def test_every_word_shown_is_written():
    """Translations and action descriptions must cover exactly what the code offers."""
    words = json.loads((HERE / "translations" / "en.json").read_text())
    described = yaml.safe_load((HERE / "services.yaml").read_text())
    icons = json.loads((HERE / "icons.json").read_text())
    assert (
        set(described) == set(words["services"]) == set(actions.ACTIONS) == set(icons["services"])
    )
    for name, (schema, _) in actions.ACTIONS.items():
        fields = {str(key) for key in schema.schema}
        assert fields == set(described[name]["fields"]) == set(words["services"][name]["fields"])
    assert {d.key for d in (*KID, *FAMILY)} == set(words["entity"]["sensor"])
