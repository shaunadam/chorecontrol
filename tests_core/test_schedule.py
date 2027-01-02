"""The date engine."""

import random
from datetime import date, timedelta
from itertools import islice, pairwise, takewhile

import pytest
from core import Invalid, Schedule
from core.schedule import Pauses, windows
from oracle import dates

D = date


def first(n, **values):
    return [d for _, d in islice(Schedule(kind="repeat", **values).nominal(values["start"]), n)]


def test_every_two_weeks_stays_every_two_weeks_whenever_you_ask():
    s = Schedule("repeat", D(2027, 1, 4), unit="week", every=2, weekdays=(0,))
    full = [d for _, d in islice(s.nominal(s.start), 20)]
    assert full[:3] == [D(2027, 1, 4), D(2027, 1, 18), D(2027, 2, 1)]
    for offset in range(200):
        since = s.start + timedelta(days=offset)
        assert next(s.nominal(since))[1] == next(d for d in full if d >= since)


def test_first_match_is_never_skipped():
    found = first(2, start=D(2027, 1, 31), unit="week", every=2, weekdays=(4,))  # a Sunday
    assert found == [D(2027, 2, 5), D(2027, 2, 19)]
    found = first(2, start=D(2027, 1, 15), unit="month", every=3, month_day=1)
    assert found == [D(2027, 2, 1), D(2027, 5, 1)]


def test_monthly_from_the_31st_goes_back_to_the_31st():
    found = first(4, start=D(2027, 1, 31), unit="month", month_day=31)
    assert found == [D(2027, 1, 31), D(2027, 2, 28), D(2027, 3, 31), D(2027, 4, 30)]


def test_leap_day_and_last_days():
    assert D(2028, 2, 29) in first(3, start=D(2028, 1, 1), unit="month", month_day=-1)
    assert first(2, start=D(2027, 1, 1), unit="month", nth=1, nth_weekday=5) == [
        D(2027, 1, 2),
        D(2027, 2, 6),
    ]
    assert first(2, start=D(2027, 1, 1), unit="month", nth=-1, nth_weekday=4) == [
        D(2027, 1, 29),
        D(2027, 2, 26),
    ]


def random_schedule(rng: random.Random) -> Schedule:
    unit = rng.choice(["day", "week", "month"])
    start = D(2026, 1, 1) + timedelta(days=rng.randrange(900))
    values = {"unit": unit, "every": rng.choice([1, 1, 2, 3, 5]), "start": start}
    if unit == "week":
        values["weekdays"] = tuple(rng.sample(range(7), rng.randint(1, 4)))
    if unit == "month" and rng.random() < 0.5:
        values["month_day"] = rng.choice([-1, 1, 15, 28, 29, 30, 31])
    elif unit == "month":
        values.update(nth=rng.choice([1, 2, 3, 4, -1]), nth_weekday=rng.randrange(7))
    if rng.random() < 0.2:
        values["until"] = start + timedelta(days=rng.randrange(400))
    values.update(early=rng.choice([0, 0, 1, 3, 10]), late=rng.choice([0, 1, 3, 20, None]))
    return Schedule("repeat", **values)


@pytest.mark.parametrize("seed", range(150))
def test_agrees_with_the_oracle(seed):
    rng = random.Random(seed)
    s = random_schedule(rng)
    end = s.start + timedelta(days=900)
    expected = dates(s, end)
    assert [d for _, d in takewhile(lambda p: p[1] <= end, s.nominal(s.start))] == expected
    # Starting from the middle gives the same dates, with the same numbering.
    since = s.start + timedelta(days=rng.randrange(-50, 800))
    middle = list(takewhile(lambda p: p[1] <= end, s.nominal(since)))
    assert middle == [(i, d) for i, d in enumerate(expected) if d >= since]


@pytest.mark.parametrize("seed", range(150))
def test_windows_dont_depend_on_when_you_look(seed):
    rng = random.Random(seed)
    s = random_schedule(rng)
    spans = []
    for _ in range(rng.randrange(4)):
        a = s.start + timedelta(days=rng.randrange(500))
        spans.append((a, a + timedelta(days=rng.randrange(40))))
    if rng.random() < 0.2:
        spans.append((s.start + timedelta(days=rng.randrange(300, 600)), None))
    pauses, end = Pauses(spans), s.start + timedelta(days=500)
    full = list(takewhile(lambda w: w.due <= end, windows(s, pauses, s.start)))
    assert [w.due for w in full] == [
        d for d in dates(s, end) if not pauses.off(d) and not _after_stop(spans, d)
    ]
    for a, b in pairwise(full):
        assert a.closes is not None and a.closes < b.due  # never two open at once
        assert b.opens >= a.due
    since = s.start + timedelta(days=rng.randrange(450))
    part = list(takewhile(lambda w: w.due <= end, windows(s, pauses, since)))
    reached = [w for w in full if w.due <= since][-1:] + [w for w in full if w.due > since]
    assert [w for w in part if w in reached] == reached


def _after_stop(spans, day):
    return any(b is None and day >= a for a, b in spans)


def test_days_off_dont_use_up_the_time_to_do_something():
    s = Schedule("repeat", D(2027, 1, 4), unit="week", weekdays=(0,), late=2)
    away = Pauses([(D(2027, 1, 5), D(2027, 1, 8))])
    assert next(windows(s, away, s.start)).closes == D(2027, 1, 10)


def test_a_one_time_chore_waits_for_the_family_to_come_home():
    s = Schedule("once", D(2027, 1, 4))
    (window,) = windows(s, Pauses([(D(2027, 1, 3), D(2027, 1, 9))]), s.start)
    assert (window.due, window.period) == (D(2027, 1, 10), "2027-01-04")


@pytest.mark.parametrize(
    "values",
    [
        {"kind": "sometimes"},
        {"kind": "repeat", "unit": "week"},
        {"kind": "repeat", "unit": "month"},
        {"kind": "repeat", "unit": "month", "month_day": 32},
        {"kind": "repeat", "unit": "month", "month_day": 1, "nth": 1, "nth_weekday": 1},
        {"kind": "repeat", "every": 0},
        {"kind": "after"},
        {"kind": "once", "until": D(2020, 1, 1)},
        {"kind": "once", "early": -1},
    ],
)
def test_nonsense_is_refused_rather_than_guessed(values):
    with pytest.raises(Invalid):
        Schedule(start=D(2027, 1, 1), **values)


def test_survives_saving():
    for seed in range(50):
        s = random_schedule(random.Random(seed))
        assert Schedule.from_dict(s.to_dict()) == s
    for bad in (
        {},
        {"kind": "once", "start": "soon"},
        {"kind": "once", "start": "2027-01-01", "x": 1},
    ):
        with pytest.raises(Invalid):
            Schedule.from_dict(bad)
