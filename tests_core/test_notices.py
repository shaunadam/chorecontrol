"""What phones are told."""

from __future__ import annotations

from datetime import timedelta

import pytest
from core import Invalid, notices


def waiting(fam):
    return notices.to_answer(fam.board())


def news(fam, done):
    return notices.news(fam.app.describe(done["action"]), fam.board())


def test_one_notice_per_kid_and_one_per_reward(fam):
    emma, jack = fam.emma, fam.jack
    bed, dishes = fam.chore("Bed", points=2), fam.chore("Dishes")
    ice = fam.app.save_reward(fam.parent, name="Ice cream", cost=10)
    assert waiting(fam) == {}
    fam.do(fam.open(bed)[0], emma)
    only = waiting(fam)[f"check-{emma}"]
    assert (only.title, only.message) == ("Emma: Bed", "Done! 2 points.")
    assert [b.title for b in only.buttons] == ["Approve", "Great job!", "Redo"]
    fam.do(fam.open(dishes)[0], emma)
    fam.do(next(i for i in fam.open(bed) if i["kid"] == jack), jack)
    fam.app.adjust(fam.parent, jack, 11, "Help")
    fam.app.ask(fam.wall, ice, jack)
    found = waiting(fam)
    assert len(found) == 3
    both = found[f"check-{emma}"]
    assert both.title == "Emma: 2 chores to check"
    assert both.message == "Bed and Dishes. 7 points in all."
    assert [b.title for b in both.buttons] == ["Approve all", "Great job!"]
    asked = next(n for tag, n in found.items() if tag.startswith("reward-"))
    assert asked.title == "Jack would like: Ice cream"
    assert asked.message == "Spends 10 points, 1 left after."


def test_helpers_are_named_together(fam):
    chore = fam.chore("Garage", who="together", points=20)
    fam.do(fam.open(chore)[0], fam.emma, fam.jack)
    (only,) = waiting(fam).values()
    assert (only.title, only.message) == ("Emma and Jack: Garage", "Done! 20 points each.")


def test_kids_hear_good_news(fam):
    emma = fam.emma
    ice = fam.app.save_reward(fam.parent, name="Ice cream", cost=7)
    fam.app.set_goal(fam.parent, emma, ice)
    turns = [fam.do(fam.open(fam.chore(n, points=p))[0], emma) for n, p in (("Bed", 2), ("Bin", 5))]
    assert news(fam, turns[0]) == {}  # their own doing isn't news
    done = fam.app.approve(fam.parent, [t["turn"] for t in turns], "You star")
    told = news(fam, done)
    assert list(told) == [emma]
    assert told[emma].title == "You star +7"
    assert told[emma].message == "Bed and Bin. You have 7 points, enough for Ice cream!"
    asked = fam.app.ask(fam.wall, ice, emma)
    assert news(fam, asked) == {}
    request = fam.board()["rewards_to_ok"][0]["redemption_id"]
    no = news(fam, fam.app.decline_reward(fam.parent, request))[emma]
    assert no.message == "Your 7 points came back. You have 7 points."


def test_sent_back_is_kind_and_losing_points_is_silent(fam):
    turn = fam.do(fam.open(fam.chore("Bed"))[0], fam.emma)["turn"]
    told = news(fam, fam.app.redo(fam.parent, turn, "The pillow too."))[fam.emma]
    assert told.title == "Almost there: Bed"
    assert told.message == "The pillow too. It's still worth 5 points."
    undone = fam.app.adjust(fam.parent, fam.emma, 3, "Helping")
    assert news(fam, undone)[fam.emma].title == "Nice one! +3"
    assert news(fam, fam.app.adjust(fam.parent, fam.emma, -1, "Oops")) == {}
    fam.app.adjust(fam.parent, fam.emma, 1, "Back")
    assert news(fam, fam.app.undo(fam.parent, undone["action"])) == {}


def test_the_daily_reminder(fam):
    assert notices.reminder_for_parent(fam.board()) is None  # no chores, nothing to say
    bed = fam.chore("Bed", points=2, schedule={"every": 7, "late": 3})
    fam.chore("Bin", who="anyone")
    fam.chore("Later", who="anyone", schedule={"start": fam.today + timedelta(5), "early": 6})
    fam.chore("Extra", who="anyone", bonus=True)
    fam.do(fam.open(bed)[0], fam.emma)
    told = notices.reminder_for_parent(fam.board())
    assert told.message == "Jack: Bed\nAnyone: Bin"
    assert notices.reminder_for_kid(fam.kid(fam.emma)) is None
    jack = notices.reminder_for_kid(fam.kid(fam.jack))
    assert (jack.title, jack.message) == ("1 to go today", "Bed. Worth 2 points.")
    fam.sleep()
    assert "Jack: Bed (overdue)" in notices.reminder_for_parent(fam.board()).message
    assert "overdue" not in notices.reminder_for_kid(fam.kid(fam.jack)).message


def test_all_done_is_worth_saying(fam):
    bed = fam.chore("Bed", kids=[fam.emma])
    fam.do(fam.open(bed)[0], fam.emma)
    assert notices.reminder_for_parent(fam.board()).title == "All done for today!"


@pytest.mark.parametrize("bad", ["", "24:00", "7:30", "17:60", "17:30\n", "noon"])
def test_reminder_times(fam, bad):
    fam.app.set_reminder(fam.parent, "17:30")
    with pytest.raises(Invalid):
        fam.app.set_reminder(fam.parent, bad)
    assert fam.app.reach()[1] == "17:30"
    fam.app.set_reminder(fam.parent, None)
    assert fam.app.household(fam.parent)["reminder"] is None
