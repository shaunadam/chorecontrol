"""The things the core works with. Rows come from the store; nothing here decides rules."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from .schedule import Schedule

if TYPE_CHECKING:
    from datetime import date

WHO = ("each", "anyone", "turns", "together")

# The only states ever stored. "Overdue", "can do early" and the rest are calculated.
OPEN, WAITING, APPROVED, SKIPPED, MISSED = "open", "waiting", "approved", "skipped", "missed"
DECLINED = "declined"

SHARED = 0  # the slot of a turn that isn't one particular kid's


@dataclass(frozen=True)
class Actor:
    """Who is asking. Comes from the signed-in user, never from the request."""

    role: str  # parent, kid, screen (the shared wall) or system
    member_id: int | None = None

    @property
    def parent(self) -> bool:
        """Whether this actor has a parent's rights."""
        return self.role in ("parent", "system")


SYSTEM = Actor("system")


@dataclass(frozen=True)
class Member:
    """A person in the family."""

    id: int
    name: str
    role: str
    color: str | None
    avatar: str | None
    ha_user_id: str | None
    notify: str | None
    goal_id: int | None
    archived: bool


@dataclass(frozen=True)
class Chore:
    """A chore's definition. `kids` is in rotation order."""

    id: int
    name: str
    description: str
    icon: str | None
    who: str
    schedule: Schedule
    points: int
    needs_approval: bool
    auto_approve_days: int | None
    bonus: bool
    since: date  # occurrences due before this belong to an older definition
    archived: bool
    kids: tuple[int, ...]


@dataclass(frozen=True)
class Turn:
    """An occurrence that someone has acted on, or that was missed."""

    id: int
    chore_id: int
    period: str
    slot: int
    kid_id: int | None
    due: date | None
    closes: date | None
    state: str
    points: int
    late: bool
    acted_on: date | None
    done_at: str | None
    note: str | None
    redo_on: date | None
    decided_on: date | None
    thanks: str | None
    rev: int
    kids: tuple[int, ...]  # who did it


@dataclass(frozen=True)
class Reward:
    """Something to spend points on."""

    id: int
    name: str
    description: str
    icon: str | None
    cost: int
    cooldown_days: int
    max_per_kid: int | None
    max_total: int | None
    needs_approval: bool
    archived: bool


@dataclass(frozen=True)
class Redemption:
    """A kid's request for a reward."""

    id: int
    reward_id: int
    member_id: int
    cost: int
    state: str
    asked_on: date
    decided_on: date | None
    rev: int


@dataclass(frozen=True)
class OpenTurn:
    """An occurrence that can be done today. Calculated, never stored."""

    chore: Chore
    period: str
    slot: int
    kid_id: int | None  # whose it is; None = whoever does it
    due: date | None
    closes: date | None
    turn: Turn | None = None  # set when it was sent back, or handed to someone else

    @property
    def redo(self) -> bool:
        """Whether a parent sent it back."""
        return self.turn is not None and self.turn.redo_on is not None

    @property
    def key(self) -> dict[str, Any]:
        """What a caller sends back to act on this turn."""
        return {"chore_id": self.chore.id, "period": self.period, "slot": self.slot}
