"""A second, deliberately naive opinion on which dates a repeat falls on.

It tests every single day against the plain meaning of the schedule, sharing no code
or arithmetic with the real one.
"""

from __future__ import annotations

from calendar import monthrange
from datetime import date, timedelta


def _matches(s, day: date) -> bool:
    if s.unit == "week":
        return day.weekday() in s.weekdays
    length = monthrange(day.year, day.month)[1]
    if s.month_day == -1:
        return day.day == length
    if s.month_day is not None:
        return day.day == min(s.month_day, length)
    if day.weekday() != s.nth_weekday:
        return False
    same = [
        d for d in range(1, length + 1) if date(day.year, day.month, d).weekday() == day.weekday()
    ]
    return day.day == (same[-1] if s.nth == -1 else same[s.nth - 1])


def dates(s, end: date) -> list[date]:
    if s.kind == "once":
        return [s.start] if s.start <= end else []
    out, day, skip, group = [], s.start, 0, None
    while day <= end and (s.until is None or day <= s.until):
        if s.unit == "day":
            if skip == 0:
                out.append(day)
                skip = s.every
            skip -= 1
        elif _matches(s, day):
            now = day - timedelta(days=day.weekday()) if s.unit == "week" else (day.year, day.month)
            if now != group:  # a new week or month that has a match in it
                skip = 0 if group is None else (skip + 1) % s.every
                group = now
            if skip == 0:
                out.append(day)
        day += timedelta(days=1)
    return out
