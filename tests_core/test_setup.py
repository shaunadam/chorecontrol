"""What the setup screens read: definitions, finished chores and points history."""

from datetime import timedelta

import pytest
from core import NotAllowed

DAY = timedelta(1)


def finished(fam) -> dict:
    return {c["name"]: c["finished"] for c in fam.app.household(fam.parent)["chores"]}


def test_a_chore_is_finished_once_nothing_more_can_come_of_it(fam):
    fam.chore("Daily")
    fam.chore("Once", schedule={"kind": "once", "start": fam.today + 2 * DAY, "early": 5})
    fam.chore("Ending", schedule={"start": fam.today, "until": fam.today + DAY})
    fam.chore("Single", who="anyone", schedule={"kind": "anytime"})
    fam.chore("Again", who="anyone", schedule={"kind": "anytime", "gap": 3})
    fam.chore("Filter", who="anyone", schedule={"kind": "after", "gap": 30})
    later = fam.chore("Later", schedule={"kind": "once", "start": fam.today + 30 * DAY})
    assert not any(finished(fam).values())

    once, single = (c["id"] for c in fam.app.household(fam.parent)["chores"][1:4:2])
    first = fam.do(fam.open(once)[0], fam.emma)["turn"]
    turn = fam.do(fam.open(single)[0], fam.emma)["turn"]
    assert not finished(fam)["Once"]  # Jack's is still to do
    assert not finished(fam)["Single"]  # a parent might send it back
    fam.app.approve(fam.parent, [first, turn])
    assert finished(fam)["Single"]

    fam.app.pause_chore(fam.parent, later)
    fam.sleep(3)
    got = finished(fam)
    assert [n for n, over in got.items() if over] == ["Once", "Ending", "Single"]


def test_points_history_explains_every_point(fam):
    fam.app.adjust(fam.parent, fam.emma, 20, "Helped grandma")
    oops = fam.app.adjust(fam.parent, fam.emma, 99, "Oops")["action"]
    fam.app.undo(fam.parent, oops)
    turn = fam.do(fam.open(fam.chore("Dishes"))[0], fam.emma)["turn"]
    fam.app.approve(fam.parent, [turn])
    treat = fam.app.save_reward(fam.parent, name="Ice cream", cost=15)
    fam.app.ask(fam.as_emma, treat, fam.emma)

    page = fam.app.history(fam.parent, fam.emma)
    got = [(e["kind"], e["name"], e["delta"], e["total"], e["by"]) for e in page["entries"]]
    assert got == [
        ("reward", "Ice cream", -15, 10, "Emma"),
        ("chore", "Dishes", 5, 25, "Alex"),
        ("adjust", "Helped grandma", 20, 20, "Alex"),
    ]
    assert page["entries"][0]["total"] == fam.points(fam.emma)
    assert not page["more"]

    first = fam.app.history(fam.parent, fam.emma, count=2)
    assert first["more"]
    rest = fam.app.history(fam.parent, fam.emma, before=first["entries"][-1]["id"], count=2)
    assert [e["name"] for e in rest["entries"]] == ["Helped grandma"]
    assert not rest["more"]
    assert fam.app.history(fam.parent, fam.jack) == {"entries": [], "more": False}


def test_a_refused_reward_shows_both_ways(fam):
    fam.app.adjust(fam.parent, fam.emma, 20, "Start")
    treat = fam.app.save_reward(fam.parent, name="Ice cream", cost=15)
    asked = fam.app.ask(fam.as_emma, treat, fam.emma)["redemption"]
    fam.app.decline_reward(fam.parent, asked)
    entries = fam.app.history(fam.parent, fam.emma)["entries"]
    assert [(e["name"], e["delta"], e["total"]) for e in entries] == [
        ("Ice cream", 15, 20),
        ("Ice cream", -15, 5),
        ("Start", 20, 20),
    ]


def test_only_parents_see_the_history(fam):
    for actor in (fam.wall, fam.as_emma):
        with pytest.raises(NotAllowed):
            fam.app.history(actor, fam.emma)
