"""Run a household for over a year, day by day, and check the books every night."""

import random
from collections import Counter
from datetime import date, timedelta
from time import perf_counter

import pytest
from core import Conflict, Schedule
from oracle import dates

DAYS = 430  # from 20 Jan 2028: a leap day, both clock changes, every month end


def chores(fam):
    week = {"unit": "week"}
    return [
        fam.chore("Bed", needs_approval=False),
        fam.chore("Cat", who="turns", needs_approval=False),
        fam.chore("Dishes", who="anyone"),
        fam.chore("Trash", who="turns", schedule={**week, "weekdays": (3,), "late": 2}),
        fam.chore(
            "Laundry", schedule={**week, "every": 2, "weekdays": (0, 5), "early": 3, "late": 1}
        ),
        fam.chore("Filter", who="anyone", schedule={"unit": "month", "month_day": 31, "late": 5}),
        fam.chore(
            "Garage",
            who="together",
            schedule={"unit": "month", "nth": -1, "nth_weekday": 5, "early": 4, "late": None},
        ),
        fam.chore(
            "Every three", who="turns", schedule={"every": 3, "late": 1}, auto_approve_days=3
        ),
        fam.chore("Bonus", who="anyone", bonus=True),
        fam.chore("Plants", who="turns", schedule={"kind": "after", "gap": 4, "early": 1}),
        fam.chore("Car", who="together", schedule={"kind": "anytime", "gap": 7}),
        fam.chore(
            "Once", schedule={"kind": "once", "start": fam.today + timedelta(days=40), "late": 30}
        ),
    ]


def a_day(fam, rng, spend):  # noqa: PLR0912
    """People doing things, in no particular order, sometimes changing their minds."""
    board = fam.board()
    items = [(i, k["id"]) for k in board["kids"] for p in ("todo", "early", "bonus") for i in k[p]]
    items += [(i, None) for i in board["up_for_grabs"]]
    rng.shuffle(items)
    for item, kid in items:
        if rng.random() < 0.35:
            continue
        if item["who"] == "together":
            kids = rng.sample(item["kids"], rng.randint(1, 2))
        else:
            kids = [kid or rng.choice(item["kids"])]
        try:
            did = fam.do(item, *kids)
        except Conflict:
            assert item["timing"] == "redo"  # already redone by the other helper
            continue
        if rng.random() < 0.1:
            fam.app.undo(fam.wall, did["action"])
    for turn in fam.board()["chores_to_check"]:
        roll = rng.random()
        if roll < 0.6:
            done = fam.app.approve(fam.parent, [turn["turn_id"]])
            if rng.random() < 0.1:
                fam.app.undo(fam.parent, done["action"])
        elif roll < 0.75:
            fam.app.redo(fam.parent, turn["turn_id"], "Again please")
    for kid in (fam.emma, fam.jack):
        if fam.points(kid) >= 50 and rng.random() < 0.3:
            asked = fam.app.ask(fam.wall, spend, kid)["redemption"]
            if rng.random() < 0.7:
                fam.app.approve_rewards(fam.parent, [asked])
            else:
                fam.app.decline_reward(fam.parent, asked)


def check_books(fam):
    """Work out everyone's points from the turns and rewards alone, and compare."""
    expected = Counter({fam.emma: 0, fam.jack: 0})
    for turn in fam.store.turns("state = 'approved'"):
        for kid in turn.kids:
            expected[kid] += turn.points
    for asked in fam.store.redemptions("state != 'declined'"):
        expected[asked.member_id] -= asked.cost
    balances = fam.store.balances()
    assert {k: balances[k] for k in expected} == dict(expected)
    assert min(balances.values()) >= 0


@pytest.mark.parametrize("seed", range(6))
def test_a_year(make, seed):
    rng = random.Random(seed)
    fam = make(date(2028, 1, 20))
    made = chores(fam)
    spend = fam.app.save_reward(fam.parent, name="Treat", cost=50)
    offline = seed % 2 == 1  # every other run, nobody looks for days at a time
    for _ in range(DAYS):
        board = fam.board()
        keys = Counter(
            (i["chore_id"], i["period"], i["slot"], k["id"])
            for k in board["kids"]
            for part in ("todo", "early", "bonus")
            for i in k[part]
        )
        assert max(keys.values(), default=1) == 1
        changed = fam.store._db.total_changes
        assert fam.app.rollover() is False
        assert fam.board() == board
        assert fam.store._db.total_changes == changed  # looking again changes nothing
        a_day(fam, rng, spend)
        if fam.today.day % 7 == 0:
            check_books(fam)
        fam.sleep(rng.choice([1, 1, 2, 9]) if offline else 1)
    fam.board()
    check_books(fam)

    # Every date the schedule promised is there exactly once, and no others.
    for chore in (fam.store.chores()[c] for c in made):
        turns = fam.store.turns("chore_id = ?", (chore.id,))
        if not chore.schedule.dated or chore.bonus:
            assert all(t.state != "missed" for t in turns)
            continue
        slots = chore.kids if chore.who == "each" else (0,)
        closed = Counter((t.due, t.slot) for t in turns if t.due < fam.today - timedelta(days=40))
        due = dates(chore.schedule, fam.today - timedelta(days=41))
        assert closed == Counter((d, s) for d in due for s in slots), chore.name
        if chore.who == "turns":
            order = {d: chore.kids[i % 2] for i, d in enumerate(due)}
            assert all(t.kid_id == order[t.due] for t in turns if t.due in order)


def test_a_long_holiday_and_pauses_leave_no_trace(make):
    """The same year with time off: nothing falls on those days, and nothing is missed."""
    fam = make(date(2028, 1, 20))
    made = chores(fam)
    first, last = date(2028, 7, 1), date(2028, 7, 21)
    fam.app.add_holiday(fam.parent, first, last)
    while fam.today < date(2028, 9, 1):
        fam.board()
        if fam.today == date(2028, 3, 1):
            fam.app.pause_chore(fam.parent, made[0])
        if fam.today == date(2028, 4, 1):
            fam.app.resume_chore(fam.parent, made[0])
        fam.sleep()
    turns = fam.store.turns()
    assert not [t for t in turns if first <= t.due <= last]
    bed = {t.due for t in turns if t.chore_id == made[0]}
    assert not [d for d in bed if date(2028, 3, 1) <= d < date(2028, 4, 1)]
    assert {date(2028, 2, 29), date(2028, 4, 1), date(2028, 6, 30), date(2028, 7, 22)} <= bed


def test_changing_the_schedule_midway_is_clean(make):
    fam = make(date(2028, 1, 20))
    chore = fam.chore(kids=[fam.emma], schedule={"unit": "week", "weekdays": (3,), "late": 2})
    for _ in range(60):
        fam.board()
        fam.sleep()
    changed = fam.today
    new = Schedule("repeat", changed, unit="week", every=2, weekdays=(5,))
    fam.app.save_chore(fam.parent, chore, schedule=new)
    for _ in range(120):
        fam.board()
        fam.sleep()
    after = [t.due for t in fam.store.turns("chore_id = ?", (chore,)) if t.due >= changed]
    assert after == dates(new, fam.today - timedelta(days=1))


def test_years_of_history_stay_quick(make):
    fam = make(date(2028, 1, 20))
    for n in range(20):
        fam.chore(f"Daily {n}", needs_approval=False)
    fam.sleep(3 * 365)
    fam.board()  # records three years of missed chores in one go
    assert fam.store.one("SELECT COUNT(*) FROM turn") > 40_000
    start = perf_counter()
    fam.board()
    assert perf_counter() - start < 1
