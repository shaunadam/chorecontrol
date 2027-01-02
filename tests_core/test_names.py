"""Acting by name, and the other things Home Assistant needs."""

import json
import shutil
import threading
import time
from datetime import timedelta

import pytest
from core import SYSTEM, ByName, Conflict, Invalid, NotAllowed, NotFound, Store


def test_the_whole_cycle_by_name(fam):
    say = ByName(fam.app)
    fam.chore("Dishes", who="anyone", points=30)
    fam.app.save_reward(fam.parent, name="Ice cream", cost=20)
    say.done(fam.wall, "dishes ", ["EMMA"])
    say.approve(fam.parent, thanks="Lovely")
    say.ask(fam.as_emma, "ice cream")
    say.approve_reward(fam.parent)
    assert fam.points(fam.emma) == 10
    say.adjust(fam.parent, "Emma", 5, "Helped a neighbour")
    fam.app.undo(fam.parent)
    assert fam.points(fam.emma) == 10


def test_each_kid_means_their_own(fam):
    say = ByName(fam.app)
    fam.chore("Bed", needs_approval=False)
    say.done(fam.wall, "Bed", ["Jack"])
    assert (fam.points(fam.emma), fam.points(fam.jack)) == (0, 5)
    with pytest.raises(NotAllowed):
        say.done(fam.as_jack, "Bed", ["Emma"])
    with pytest.raises(Invalid):
        say.done(fam.wall, "Bed")
    say.skip(fam.parent, "Bed", "Emma")
    with pytest.raises(Conflict):
        say.done(fam.as_emma, "Bed")


def test_joining_and_redoing_by_name(fam):
    say = ByName(fam.app)
    fam.chore("Garage", who="together")
    say.done(fam.wall, "Garage", ["Emma"])
    say.done(fam.as_jack, "Garage")
    say.redo(fam.parent, "Garage", note="Sweep too")
    say.done(fam.wall, "Garage", ["Emma", "Jack"])
    say.approve(fam.parent, "Garage")
    assert fam.points(fam.emma) == fam.points(fam.jack) == 5


def test_unclear_names_are_refused(fam):
    say = ByName(fam.app)
    fam.chore("Bed")
    fam.chore("Same")
    fam.chore("same")
    with pytest.raises(NotFound, match="no chore called Sofa"):
        say.done(fam.wall, "Sofa", ["Emma"])
    with pytest.raises(NotFound, match="no kid called Alex"):
        say.done(fam.wall, "Bed", ["Alex"])
    with pytest.raises(Invalid, match="more than one"):
        say.done(fam.wall, "Same", ["Emma"])
    with pytest.raises(Invalid, match="which kid"):
        say.skip(fam.parent, "Bed")
    with pytest.raises(Conflict):
        say.approve(fam.parent)
    say.done(fam.wall, "Bed", ["Emma"])
    say.done(fam.wall, "Bed", ["Jack"])
    with pytest.raises(Invalid, match="More than one"):
        say.redo(fam.parent, "Bed")


def test_kids_are_refused_by_name_too(fam):
    say = ByName(fam.app)
    fam.chore("Bed")
    say.done(fam.wall, "Bed", ["Emma"])
    for actor in (fam.as_emma, fam.wall):
        for act in (
            say.approve,
            lambda a: say.redo(a, "Bed"),
            lambda a: say.skip(a, "Bed", "Jack"),
            lambda a: say.adjust(a, "Emma", 5, "x"),
            say.approve_reward,
            lambda a: say.decline_reward(a, "x"),
        ):
            with pytest.raises(NotAllowed):
                act(actor)


def test_undoing_the_last_thing_is_only_ever_your_own(fam):
    fam.chore("Bed", kids=[fam.emma])
    fam.do(fam.open(1)[0])
    with pytest.raises(NotFound):
        fam.app.undo(fam.as_emma)
    fam.app.undo(fam.wall)
    with pytest.raises(NotFound):
        fam.app.undo(fam.wall)


def test_undo_done_by_turn(fam):
    fam.chore("Bed", kids=[fam.emma])
    turn = fam.do(fam.open(1)[0], actor=fam.as_emma)["turn"]
    with pytest.raises(NotAllowed):
        fam.app.undo_done(fam.as_jack, turn)
    fam.app.undo_done(fam.as_emma, turn)
    assert len(fam.open(1)) == 1


def test_describe(fam):
    fam.chore("Garage", who="together")
    did = fam.do(fam.open(1)[0], fam.emma, fam.jack)
    item = {
        "name": "Garage",
        "kids": ["Emma", "Jack"],
        "kid_ids": [fam.emma, fam.jack],
        "points": 5,
        "note": None,
        "thanks": None,
    }
    assert fam.app.describe(did["action"]) == {
        "kind": "done",
        "by": None,
        "role": "screen",
        "items": [item],
    }
    ok = fam.app.approve(fam.parent, [did["turn"]])
    undone = fam.app.undo(fam.parent, ok["action"])
    assert fam.app.describe(undone["action"]) == {
        "kind": "undo",
        "by": "Alex",
        "role": "parent",
        "items": [item],
    }
    assert fam.app.describe(999) is None


def test_calendar_shows_today_onwards(fam):
    chore = fam.chore("Bed", kids=[fam.emma])
    days = [e["due"] for e in fam.app.calendar(fam.today - timedelta(5), fam.today + timedelta(2))]
    assert days == ["2027-01-04", "2027-01-05", "2027-01-06"]
    fam.do(fam.open(chore)[0])
    assert len(fam.app.calendar(fam.today, fam.today)) == 0


def test_household_lists_everything_as_json(fam):
    fam.chore("Bed")
    fam.app.pause_chore(fam.parent, 1)
    found = json.loads(json.dumps(fam.app.household(fam.parent)))
    assert found["chores"][0]["paused"] is True
    assert [m["name"] for m in found["members"]] == ["Alex", "Emma", "Jack"]


def test_a_copy_taken_during_heavy_use_opens_cleanly(fam, tmp_path):
    """The main file first and the -wal file later, mid-write, as a backup would."""
    stop = threading.Event()
    wrote = []

    def busy():
        while not stop.is_set():
            fam.app.adjust(SYSTEM, fam.emma, 1, "Busy")
            wrote.append(1)

    thread = threading.Thread(target=busy)
    thread.start()
    try:
        for n in range(8):
            fam.store.freeze()
            before = len(wrote)
            copy = tmp_path / f"copy{n}.db"
            shutil.copy(fam.store.path, copy)
            while len(wrote) < before + 30:
                time.sleep(0.001)
            shutil.copy(fam.store.path + "-wal", f"{copy}-wal")
            fam.store.thaw()
            restored = Store(copy)
            assert restored.one("PRAGMA integrity_check") == "ok"
            assert restored.balances()[fam.emma] >= before
            assert restored.rows("PRAGMA foreign_key_check") == []
            restored.close()
    finally:
        stop.set()
        thread.join()


def test_a_kid_redoing_a_shared_chore_keeps_the_others_in(fam):
    fam.chore("Garage", who="together")
    turn = fam.do(fam.open(1)[0], fam.emma, fam.jack)["turn"]
    fam.app.redo(fam.parent, turn, "Sweep")
    todo = fam.app.board(fam.as_emma)["kids"][0]["todo"][0]
    assert todo["doers"] == [fam.emma, fam.jack]
    fam.app.done(fam.as_emma, 1, todo["period"], todo["slot"], [fam.emma])
    fam.app.approve(fam.parent, [turn])
    assert fam.points(fam.emma) == fam.points(fam.jack) == 5


def test_the_board_says_what_each_kid_can_do_with_each_reward(fam):
    def reward(**values):
        return fam.app.save_reward(fam.parent, needs_approval=False, **values)

    near = reward(name="Near", cost=5, cooldown_days=3)
    far = reward(name="Far", cost=50)
    one = reward(name="One", cost=5, max_total=1)
    fam.app.adjust(fam.parent, fam.emma, 12, "Start")

    def states():
        board = fam.app.board(fam.wall)
        assert [r["id"] for r in board["rewards"]] == [near, one, far]  # cheapest first
        return [[k["rewards"][r]["state"] for r in (near, far, one)] for k in board["kids"]]

    assert states() == [["ready", "short", "ready"], ["short", "short", "short"]]
    fam.app.ask(fam.as_emma, near, fam.emma)
    fam.app.ask(fam.as_emma, one, fam.emma)
    assert states() == [["resting", "short", "gone"], ["short", "short", "gone"]]


def test_only_parents_see_whats_coming_up(fam):
    fam.chore("Bed")
    fam.chore("Trash", schedule={"kind": "once", "start": fam.today + timedelta(2)})
    assert [e["name"] for e in fam.app.board(fam.parent)["coming_up"]] == ["Trash"]
    assert "coming_up" not in fam.app.board(fam.wall)
