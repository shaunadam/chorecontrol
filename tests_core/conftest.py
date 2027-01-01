"""Fixtures for the 2.0 core. No Home Assistant, no mocks: a real database and a fake clock."""

from __future__ import annotations

import importlib.util
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest


def _load_core() -> None:
    """Import the core by itself, without running the integration that contains it."""
    folder = Path(__file__).parents[1] / "custom_components" / "chorecontrol" / "core"
    spec = importlib.util.spec_from_file_location("core", folder / "__init__.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules["core"] = module
    spec.loader.exec_module(module)


_load_core()

from core import Actor, Schedule, Service, Store  # noqa: E402

ZONE = ZoneInfo("America/Edmonton")


class Family:
    """A parent, two kids, a wall screen and a clock the test can move."""

    def __init__(self, path, start: date) -> None:
        self.time = datetime(start.year, start.month, start.day, 9, tzinfo=ZONE)
        self.store = Store(path)
        self.app = Service(self.store, lambda: self.time)
        system = Actor("system")
        self.parent = Actor("parent", self.app.save_member(system, name="Alex", role="parent"))
        self.emma = self.app.save_member(self.parent, name="Emma", role="kid")
        self.jack = self.app.save_member(self.parent, name="Jack", role="kid")
        self.wall = Actor("screen")
        self.as_emma, self.as_jack = Actor("kid", self.emma), Actor("kid", self.jack)

    @property
    def today(self) -> date:
        return self.time.date()

    def sleep(self, days: int = 1) -> None:
        day = self.today + timedelta(days=days)
        self.time = datetime(day.year, day.month, day.day, 9, tzinfo=ZONE)

    def go_to(self, day: date) -> None:
        self.sleep((day - self.today).days)

    def chore(self, name="Chore", who="each", kids=None, points=5, schedule=None, **values) -> int:
        when = {"kind": "repeat", "start": self.today, **(schedule or {})}
        return self.app.save_chore(
            self.parent,
            name=name,
            who=who,
            kids=kids or [self.emma, self.jack],
            points=points,
            schedule=Schedule(**when),
            **values,
        )

    def board(self) -> dict:
        return self.app.board(self.parent)

    def kid(self, kid: int) -> dict:
        return next(k for k in self.board()["kids"] if k["id"] == kid)

    def open(self, chore: int) -> list[dict]:
        """Everything open for a chore, with whose it is."""
        board = self.board()
        found = [
            {**i, "kid": k["id"]}
            for k in board["kids"]
            for part in ("todo", "early", "bonus")
            for i in k[part]
        ]
        found += [{**i, "kid": None} for i in board["up_for_grabs"]]
        return [i for i in found if i["chore_id"] == chore]

    def do(self, item: dict, *kids: int, actor=None) -> dict:
        key = (item["chore_id"], item["period"], item["slot"])
        return self.app.done(actor or self.wall, *key, list(kids) or [item["kid"]])

    def points(self, kid: int) -> int:
        return self.store.balances()[kid]

    def states(self, chore: int) -> list[str]:
        return [t.state for t in self.store.turns("chore_id = ?", (chore,))]


@pytest.fixture
def make(tmp_path):
    """Build a family starting on any date."""
    made = []

    def build(start: date = date(2027, 1, 4)) -> Family:  # a Monday
        made.append(Family(tmp_path / f"{len(made)}.db", start))
        return made[-1]

    yield build
    for family in made:
        family.store.close()


@pytest.fixture
def fam(make) -> Family:
    return make()
