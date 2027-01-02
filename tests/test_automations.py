"""The automations in the documentation, run as written."""

from __future__ import annotations

import re
from pathlib import Path

import pytest
import yaml
from homeassistant.setup import async_setup_component

DOC = Path(__file__).parent.parent / "docs/v2/AUTOMATIONS.md"
EXAMPLES = [yaml.safe_load(t) for t in re.findall(r"```yaml\n(.*?)```", DOC.read_text(), re.S)]


@pytest.fixture
async def automated(home):
    """Every example at once, in a house where the lights and speakers only take notes."""
    home.calls = []
    for domain, action in (("switch", "turn_on"), ("tts", "speak"), ("light", "turn_on")):
        home.hass.services.async_register(domain, action, home.calls.append)
    await home.act("alex", "create_chore", name="Dishes", points=5, needs_approval=False)
    assert await async_setup_component(home.hass, "automation", {"automation": EXAMPLES})
    await home.hass.async_block_till_done()
    return home


async def done(home, kid):
    await home.act("wall", "done", chore="Dishes", kids=[kid])


async def test_finishing_for_the_day(automated):
    await done(automated, "Emma")
    assert [c.domain for c in automated.calls] == ["switch"]
    await done(automated, "Jack")
    assert [c.domain for c in automated.calls] == ["switch", "tts"]


async def test_a_reward(automated):
    home = automated
    await home.act("alex", "create_reward", name="Ice cream", cost=0)
    await home.act("emma", "redeem", reward="Ice cream")
    assert home.calls == []
    await home.act("alex", "approve_reward")
    assert [c.domain for c in home.calls] == ["light"]


async def test_a_chore_and_points_from_the_house(automated):
    home = automated
    home.hass.states.async_set("sensor.washing_machine", "finished")
    await home.hass.async_block_till_done()
    assert home.state("sensor.chorecontrol_up_for_grabs") == "1"
    await home.go_to(2027, 1, 4, 19, 30)
    home.hass.states.async_set("binary_sensor.emma_tablet_charging", "on")
    await home.hass.async_block_till_done()
    assert home.points("emma") == 2


async def test_every_name_in_the_list_exists(automated):
    listed = DOC.read_text().split("## Turn the TV")[0]
    for entity in re.findall(r"`((?:binary_sensor|sensor|todo|event)\.\w+)`", listed):
        automated.state(entity)
