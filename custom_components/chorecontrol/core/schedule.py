"""Turns a schedule into dates.

This is the only place that decides dates. It works in whole local days, so clock
changes and time zones can't shift anything. Dates are always derived from the
start date and never from "today", so asking twice gives the same answer.
"""

from __future__ import annotations

from calendar import monthrange
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from typing import TYPE_CHECKING, Any

from .errors import Invalid

if TYPE_CHECKING:
    from collections.abc import Iterator, Sequence

DAY = timedelta(days=1)
LAST = -1
KINDS = ("once", "repeat", "after", "anytime")
UNITS = ("day", "week", "month")


@dataclass(frozen=True)
class Schedule:
    """When a chore happens.

    once     on `start`
    repeat   every `every` days, weeks (on `weekdays`, Monday = 0) or months (on
             `month_day`, or on the `nth` `nth_weekday`; -1 means last)
    after    `gap` days after it was last done; `start` is the first time
    anytime  no due date; available again after `gap` days, or never if None
    """

    kind: str
    start: date
    until: date | None = None
    unit: str = "day"
    every: int = 1
    weekdays: tuple[int, ...] = ()
    month_day: int | None = None
    nth: int | None = None
    nth_weekday: int | None = None
    gap: int | None = None
    early: int = 0  # days before the due date it can be done
    late: int | None = 0  # days after the due date it stays open; None = until done

    def __post_init__(self) -> None:
        """Refuse anything that couldn't produce the dates the person expects."""
        _check(self.kind in KINDS, "Choose when the chore happens.")
        _check(isinstance(self.start, date), "Choose a start date.")
        _check(self.until is None or self.until >= self.start, "The end date is before the start.")
        _check(_int(self.early, 0, 365), "Days early must be 0 to 365.")
        _check(self.late is None or _int(self.late, 0, 365), "Days open must be 0 to 365.")
        if self.kind == "repeat":
            self._check_repeat()
        elif self.kind == "after":
            _check(_int(self.gap, 1, 3650), "Choose how many days after it was last done.")
        elif self.kind == "anytime":
            _check(self.gap is None or _int(self.gap, 0, 3650), "Days between must be 0 or more.")

    def _check_repeat(self) -> None:
        _check(self.unit in UNITS, "Repeat in days, weeks or months.")
        _check(_int(self.every, 1, 365), "Repeat every 1 to 365.")
        if self.unit == "week":
            days = tuple(sorted(set(self.weekdays)))
            _check(bool(days) and all(_int(d, 0, 6) for d in days), "Choose at least one weekday.")
            object.__setattr__(self, "weekdays", days)
        if self.unit == "month":
            by_day = self.month_day is not None
            _check(by_day != (self.nth is not None), "Choose a day of the month or a weekday.")
            if by_day:
                ok = self.month_day == LAST or _int(self.month_day, 1, 31)
                _check(ok, "The day of the month must be 1 to 31, or the last day.")
            else:
                ok = self.nth == LAST or _int(self.nth, 1, 4)
                _check(ok and _int(self.nth_weekday, 0, 6), "Choose which weekday of the month.")

    @property
    def dated(self) -> bool:
        """Whether the dates are fixed in advance, whatever anyone does."""
        return self.kind in ("once", "repeat")

    def to_dict(self) -> dict[str, Any]:
        """Return a form that survives JSON."""
        data = asdict(self)
        data["start"] = self.start.isoformat()
        data["until"] = self.until.isoformat() if self.until else None
        data["weekdays"] = list(self.weekdays)
        return data

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Schedule:
        """Build from `to_dict` output or from a form."""
        try:
            values = dict(data)
            values["start"] = date.fromisoformat(values["start"])
            if values.get("until"):
                values["until"] = date.fromisoformat(values["until"])
            else:
                values["until"] = None
            values["weekdays"] = tuple(values.get("weekdays") or ())
            return cls(**values)
        except (KeyError, TypeError, ValueError) as err:
            raise Invalid("That schedule can't be read.") from err

    # Dates, before pauses. A "block" is one day, week or month of the repeat.

    def _block(self, k: int) -> list[date]:
        """Return the dates in the k-th block, counting from the start's own."""
        if self.unit == "day":
            return [self.start + k * DAY]
        if self.unit == "week":
            monday = self.start - self.start.weekday() * DAY + 7 * k * DAY
            return [monday + d * DAY for d in self.weekdays]
        months = self.start.year * 12 + self.start.month - 1 + k
        return [self._in_month(months // 12, months % 12 + 1)]

    def _in_month(self, year: int, month: int) -> date:
        first_weekday, length = monthrange(year, month)
        if self.month_day is not None:
            day = length if self.month_day == LAST else min(self.month_day, length)
            return date(year, month, day)
        assert self.nth is not None and self.nth_weekday is not None
        first = 1 + (self.nth_weekday - first_weekday) % 7
        if self.nth == LAST:
            return date(year, month, first + (length - first) // 7 * 7)
        return date(year, month, first + 7 * (self.nth - 1))

    def _first_block(self) -> int:
        """Return the block holding the first match, so that one is never skipped."""
        return 0 if any(d >= self.start for d in self._block(0)) else 1

    def nominal(self, since: date) -> Iterator[tuple[int, date]]:
        """Yield (index, date) for every date from `since` on, ignoring pauses."""
        if self.kind == "once":
            if self.start >= since:
                yield 0, self.start
            return
        if self.kind != "repeat":
            return
        origin = self._first_block()
        first = [d for d in self._block(origin) if d >= self.start]
        size = len(self._block(origin))
        step = max(0, self._blocks_between(since) - origin) // self.every
        while True:
            try:
                dates = first if step == 0 else self._block(origin + step * self.every)
            except (OverflowError, ValueError):  # past the last year Python knows
                return
            base = 0 if step == 0 else len(first) + (step - 1) * size
            for i, day in enumerate(dates):
                if self.until and day > self.until:
                    return
                if day >= since:
                    yield base + i, day
            step += 1

    def _blocks_between(self, day: date) -> int:
        if self.unit == "day":
            return (day - self.start).days
        if self.unit == "week":
            return (day - self.start).days // 7
        return (day.year - self.start.year) * 12 + day.month - self.start.month


@dataclass(frozen=True)
class Window:
    """One occurrence. `closes` is the last day it can be done; None = no limit."""

    index: int
    period: str
    due: date
    opens: date
    closes: date | None


@dataclass(frozen=True)
class Pauses:
    """Days off: a paused chore or a family holiday. An end of None is open-ended."""

    spans: Sequence[tuple[date, date | None]] = ()

    def off(self, day: date) -> bool:
        """Whether nothing is asked on this day."""
        return any(a <= day and (b is None or day <= b) for a, b in self.spans)

    def next_on(self, day: date) -> date | None:
        """Return this day, or the first one after it that isn't off."""
        moved = True
        while moved:
            moved = False
            for a, b in self.spans:
                if a <= day and (b is None or day <= b):
                    if b is None:
                        return None
                    day, moved = b + DAY, True
        return day

    def days_after(self, day: date, count: int) -> date | None:
        """Return the day `count` days later, not counting days off."""
        for _ in range(count):
            following = self.next_on(day + DAY)
            if following is None:
                return None
            day = following
        return day


def windows(schedule: Schedule, pauses: Pauses, since: date) -> Iterator[Window]:
    """Yield the occurrences of a dated schedule, from the one in force on `since`.

    Repeats that fall on a day off are dropped. A one-time chore moves to the first
    day back instead, because dropping it would lose it for good. Days off don't use
    up the days a chore stays open.

    A repeat closes before the next one is due, so the same chore is never open
    twice, and can't be done early before the previous one is due.
    """
    s = schedule
    if s.kind == "once":
        due = pauses.next_on(s.start)
        if due is not None:
            closes = None if s.late is None else pauses.days_after(due, s.late)
            yield Window(0, s.start.isoformat(), due, due - s.early * DAY, closes)
        return
    before: date | None = None
    held: tuple[int, date] | None = None
    for index, day in _kept(s, pauses, since):
        if held:
            yield _window(s, pauses, before, held, day)
            before = held[1]
        held = (index, day)
    if held:
        yield _window(s, pauses, before, held, None)


def _kept(s: Schedule, pauses: Pauses, since: date) -> Iterator[tuple[int, date]]:
    """Yield dates that aren't days off, starting with up to two before `since`."""
    forever = [a for a, b in pauses.spans if b is None]
    stop = min(forever) if forever else None
    history = (since - s.start).days
    look_back = {"day": 1, "week": 7, "month": 31}.get(s.unit, 1) * s.every * 3
    while look_back < history:
        recent = _until(s.nominal(since - look_back * DAY), since)
        if sum(not pauses.off(day) for _, day in recent) >= 2:
            break
        look_back *= 2
    start = since - min(look_back, max(history, 0)) * DAY
    for index, day in s.nominal(start):
        if stop and day >= stop:
            return
        if not pauses.off(day):
            yield index, day


def _until(items: Iterator[tuple[int, date]], end: date) -> Iterator[tuple[int, date]]:
    for index, day in items:
        if day > end:
            return
        yield index, day


def _window(
    s: Schedule, pauses: Pauses, before: date | None, this: tuple[int, date], after: date | None
) -> Window:
    index, due = this
    opens = due - s.early * DAY
    if before is not None:
        opens = max(opens, before)
    closes = None if s.late is None else pauses.days_after(due, s.late)
    if after is not None:
        closes = after - DAY if closes is None else min(closes, after - DAY)
    return Window(index, due.isoformat(), due, opens, closes)


def _check(ok: bool, message: str) -> None:
    if not ok:
        raise Invalid(message)


def _int(value: object, low: int, high: int) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and low <= value <= high
