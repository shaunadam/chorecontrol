"""Notifications, sent by Home Assistant's real phone integration to a stand-in phone."""

from __future__ import annotations

from datetime import timedelta

import pytest


@pytest.fixture
async def chores(home):
    for name in ("Dishes", "Bin"):
        await home.act("alex", "create_chore", name=name, points=5)
    await home.act("alex", "create_reward", name="Ice cream", cost=5)
    return home


async def settle(home, seconds=21):
    when = home.clock.now() + timedelta(seconds=seconds)
    home.clock.move(home.hass, when)
    await home.hass.async_block_till_done()


async def done(home, *chores, kid="Emma"):
    for chore in chores:
        await home.act("wall", "done", chore=chore, kids=[kid])


async def test_approving_from_a_locked_phone(chores, add_phone):
    home, phone = chores, await add_phone("alex")
    tag = f"check-{home.kid('Emma')}"
    await done(home, "Dishes")
    assert phone.got == []  # still settling, in case there's more
    await done(home, "Bin")
    await settle(home)
    assert len(phone.got) == 1
    sent = phone.showing[tag]
    assert (sent["title"], sent["message"]) == (
        "Emma: 2 chores to check",
        "Dishes and Bin. 10 points in all.",
    )
    assert sent["data"]["clickAction"] == sent["data"]["url"] == "/chorecontrol"
    assert not any(b.get("authenticationRequired") for b in sent["data"]["actions"])
    await phone.press("Approve all", tag)
    assert home.points("emma") == 10
    assert phone.showing == {}


async def test_thanking_and_sending_back(chores, add_phone):
    home, phone = chores, await add_phone("alex")
    emma, jack = (f"check-{home.kid(n)}" for n in ("Emma", "Jack"))
    await done(home, "Dishes")
    await done(home, "Dishes", kid="Jack")
    await settle(home)
    await phone.press("Great job!", emma)
    thanks = home.hub.data.kids[home.kid("Emma")]["thanks"]
    assert thanks == [{"words": "Great job!", "name": "Dishes"}]
    await phone.press("Redo", jack, "The pans too")
    (redo,) = [i for i in home.hub.data.kids[home.kid("Jack")]["todo"] if i["timing"] == "redo"]
    assert redo["note"] == "The pans too"
    assert phone.showing == {}


async def test_rewards(chores, add_phone):
    home, phone = chores, await add_phone("alex")
    await home.act("alex", "adjust_points", kid="Emma", points=10, reason="Start")
    for button, left in (("Not now", 10), ("Approve", 5)):
        await home.act("emma", "redeem", reward="Ice cream")
        await settle(home)
        (tag,) = phone.showing
        await phone.press(button, tag)
        assert home.points("emma") == left
        assert phone.showing == {}


async def test_an_answer_anywhere_clears_every_phone(chores, add_phone):
    home = chores
    hub = home.hub
    bob = home.users["bob"].id
    await hub.async_act(None, hub.service.save_member, name="Bob", role="parent", ha_user_id=bob)
    one, two = await add_phone("alex", "iPhone"), await add_phone("bob", "iPhone")
    await done(home, "Dishes")
    await settle(home)
    await done(home, "Bin")
    await settle(home)
    (tag,) = one.showing
    assert one.showing[tag]["title"] == "Emma: 2 chores to check"
    assert one.showing[tag]["data"]["push"] == {"interruption-level": "passive"}  # no second buzz
    old = two.showing[tag]["data"]["actions"][0]["action"]
    await one.press("Approve all", tag)
    assert one.showing == two.showing == {}
    await two.fire(old)  # pressed just before it went
    assert two.showing["problem"]["message"] == "That has already been answered."
    assert home.points("emma") == 10


async def test_undone_before_it_settles_is_never_mentioned(chores, add_phone):
    home, phone = chores, await add_phone("alex")
    await done(home, "Dishes")
    await home.act("wall", "undo")
    await settle(home)
    assert phone.got == []


async def test_a_button_only_does_what_its_owner_may(chores, add_phone):
    home, phone, hers = chores, await add_phone("alex"), await add_phone("emma")
    await done(home, "Dishes")
    await settle(home)
    (tag,) = phone.showing
    action = phone.showing[tag]["data"]["actions"][0]["action"]
    await hers.fire(action)
    assert home.points("emma") == 0
    assert hers.showing["problem"]["title"] == "Nothing was changed"
    for junk in ("chorecontrol|approve|x|", "chorecontrol|load|x|1", "chorecontrol|", "other"):
        await phone.fire(junk)
    home.hass.bus.async_fire("mobile_app_notification_action", {"action": action})  # no person
    await home.hass.async_block_till_done()
    assert home.points("emma") == 0


async def test_kids_hear_good_news_on_their_own_phone(chores, add_phone):
    home, hers = chores, await add_phone("emma")
    await done(home, "Dishes")
    await done(home, "Dishes", kid="Jack")
    await settle(home)
    assert hers.got == []
    await home.act("alex", "approve")
    (only,) = hers.got
    assert (only["title"], only["message"]) == ("Nice one! +5", "Dishes. You have 5 points.")


async def test_a_restart_neither_repeats_nor_forgets(chores, add_phone):
    home, phone = chores, await add_phone("alex")
    await done(home, "Dishes")
    await settle(home)
    assert await home.hass.config_entries.async_reload(home.entry.entry_id)
    await settle(home)
    assert len(phone.got) == 1
    await home.act("alex", "approve")
    assert phone.showing == {}


async def test_the_daily_reminder(chores, add_phone):
    home, phone, hers = chores, await add_phone("alex"), await add_phone("emma")
    await home.go_to(2027, 1, 4, 17, 31)
    assert phone.got == []
    await home.hub.async_act(None, home.hub.service.set_reminder, "17:30")
    await done(home, "Dishes", "Bin", kid="Jack")
    await done(home, "Bin")
    await home.go_to(2027, 1, 5, 17, 29)
    assert "reminder" not in phone.showing
    await home.go_to(2027, 1, 5, 17, 31)
    assert phone.showing["reminder"]["message"] == "Emma: Dishes and Bin\nJack: Dishes and Bin"
    assert hers.showing["reminder"]["title"] == "2 to go today"
    await home.hub.async_act(None, home.hub.service.set_reminder, None)
    count = len(phone.got)
    await home.go_to(2027, 1, 6, 17, 31)
    assert len(phone.got) == count


async def test_choosing_phones_and_testing_them(chores, add_phone):
    home = chores
    phone, tablet = await add_phone("alex", "Pixel"), await add_phone("alex", "Tablet")
    screen = await home.socket("alex")
    found = (await screen.ask("household"))["result"]
    assert [p["name"] for p in found["phones"]] == ["Pixel", "Tablet"]
    alex = found["members"][0]["id"]
    chosen = found["phones"][0]["id"]
    assert (await screen.ask("save_member", member_id=alex, notify=chosen))["success"]
    assert (await screen.ask("test_phones", member_id=alex))["success"]
    assert list(phone.showing) == ["test"]
    assert tablet.got == []
    await done(home, "Dishes")
    await settle(home)
    assert len(phone.showing) == 2
    assert tablet.got == []
    assert (await screen.ask("save_member", member_id=alex, notify="off"))["success"]
    await home.hass.async_block_till_done()
    assert list(phone.showing) == ["test"]  # turning it off takes away what was showing
    wall = await home.socket("wall")
    assert (await wall.ask("test_phones", member_id=alex))["error"]["code"] == "not_allowed"


async def test_a_phone_that_cant_be_reached(chores, add_phone):
    home = chores
    await add_phone("alex", "Old phone", works=False)
    await done(home, "Dishes")
    await settle(home)
    screen = await home.socket("alex")
    answer = await screen.ask("test_phones", member_id=home.hub.data.people[0].id)
    # Home Assistant logs this itself and doesn't tell us, so the words can't promise more.
    assert answer["success"]
    problems = home.hass.data["test_problems"]
    assert problems
    assert all("Old phone" in p for p in problems)
    problems.clear()
