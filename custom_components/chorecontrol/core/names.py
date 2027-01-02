"""The same actions, for callers who know names rather than numbers.

Automations, voice and Developer Tools say "Emma" and "Dishes". This finds what they
mean and hands over to `Service`, which makes every decision.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from . import rules
from .errors import Conflict, Invalid, NotFound
from .model import WAITING, Actor, Chore, OpenTurn, Redemption, Turn

if TYPE_CHECKING:
    from collections.abc import Iterable, Sequence

    from .service import Service


def _pick(name: str, found: Iterable[tuple[str, int]], what: str) -> int:
    wanted = name.strip().casefold()
    ids = [i for n, i in found if n.casefold() == wanted]
    if not ids:
        raise NotFound(f"There's no {what} called {name.strip()}.")
    if len(ids) > 1:
        raise Invalid(f"There's more than one {what} called {name.strip()}.")
    return ids[0]


class ByName:
    """Actions on chores, kids and rewards by name. Capitals don't matter."""

    def __init__(self, service: Service) -> None:
        """Wrap a service."""
        self._app = service
        self._store = service.store

    def kid(self, name: str) -> int:
        """Return a kid's number."""
        people = self._store.members().values()
        kids = [(m.name, m.id) for m in people if m.role == "kid" and not m.archived]
        return _pick(name, kids, "kid")

    def _chore(self, name: str) -> Chore:
        chores = self._store.chores()
        found = [(c.name, c.id) for c in chores.values() if not c.archived]
        return chores[_pick(name, found, "chore")]

    def _reward(self, name: str) -> int:
        rewards = self._store.rewards().values()
        return _pick(name, [(r.name, r.id) for r in rewards if not r.archived], "reward")

    def _self(self, actor: Actor, kids: Sequence[str] | None) -> list[int]:
        if kids:
            return [self.kid(name) for name in kids]
        if actor.role == "kid" and actor.member_id:
            return [actor.member_id]
        raise Invalid("Say which kid.")

    def _open(self, chore: Chore) -> list[OpenTurn]:
        turns = self._store.recent_turns(chore.id).get(chore.id, [])
        return rules.open_turns(chore, turns, self._store.pauses(chore.id), self._app.today)

    @staticmethod
    def _whose(items: Sequence[OpenTurn], kid: int) -> OpenTurn | None:
        """Return what this kid would mean: something sent back, their own, or a shared one."""
        for item in items:
            if item.redo and item.turn and kid in item.turn.kids:
                return item
        return next(
            (i for i in items if i.kid_id == kid),
            next((i for i in items if i.kid_id is None and not i.redo), None),
        )

    def _waiting(self, kid: str | None, chore: str | None) -> list[Turn]:
        kid_id = self.kid(kid) if kid else None
        names = {c.id: c.name.casefold() for c in self._store.chores().values()}
        wanted = chore.strip().casefold() if chore else None
        found = [
            t
            for t in self._store.turns("state = ?", (WAITING,))
            if (kid_id is None or kid_id in t.kids) and (wanted in (None, names[t.chore_id]))
        ]
        if not found:
            raise Conflict("Nothing like that is waiting for approval.")
        return found

    def done(self, actor: Actor, chore: str, kids: Sequence[str] | None = None) -> dict[str, Any]:
        """Say a chore is done."""
        with self._store.writing():
            self._app.rollover()
            doers, found = self._self(actor, kids), self._chore(chore)
            items = self._open(found)
            item = self._whose(items, doers[0]) or (items[0] if items else None)
            if item:
                return self._app.done(actor, found.id, item.period, item.slot, doers)
            for turn in reversed(
                self._store.turns("chore_id = ? AND state = 'waiting'", (found.id,))
            ):
                if found.who == "together":
                    return self._app.done(actor, found.id, turn.period, turn.slot, doers)
            raise Conflict("That can't be done today. It may already be done.")

    def skip(self, actor: Actor, chore: str, kid: str | None = None) -> dict[str, Any]:
        """Let someone off a chore."""
        with self._store.writing():
            self._app.rollover()
            found = self._chore(chore)
            items = self._open(found)
            if kid:
                item = self._whose(items, self.kid(kid))
            elif len(items) > 1:
                raise Invalid("Say which kid.")
            else:
                item = items[0] if items else None
            if item is None:
                raise Conflict("That can't be done today. It may already be done.")
            return self._app.skip(actor, found.id, item.period, item.slot)

    def approve(
        self,
        actor: Actor,
        chore: str | None = None,
        kid: str | None = None,
        thanks: str | None = None,
    ) -> dict[str, Any]:
        """Approve what's waiting: all of it, one kid's, or one chore."""
        rules.need_parent(actor)
        with self._store.writing():
            return self._app.approve(actor, [t.id for t in self._waiting(kid, chore)], thanks)

    def redo(
        self, actor: Actor, chore: str, kid: str | None = None, note: str = ""
    ) -> dict[str, Any]:
        """Send a chore back."""
        rules.need_parent(actor)
        with self._store.writing():
            found = self._waiting(kid, chore)
            if len(found) > 1:
                raise Invalid("More than one is waiting. Say which kid.")
            return self._app.redo(actor, found[0].id, note)

    def ask(self, actor: Actor, reward: str, kid: str | None = None) -> dict[str, Any]:
        """Ask for a reward."""
        kids = self._self(actor, [kid] if kid else None)
        return self._app.ask(actor, self._reward(reward), kids[0])

    def _asked(self, kid: str | None, reward: str | None) -> list[Redemption]:
        kid_id = self.kid(kid) if kid else None
        names = {r.id: r.name.casefold() for r in self._store.rewards().values()}
        wanted = reward.strip().casefold() if reward else None
        found = [
            r
            for r in self._store.redemptions("state = ?", (WAITING,))
            if kid_id in (None, r.member_id) and wanted in (None, names[r.reward_id])
        ]
        if not found:
            raise Conflict("Nothing like that is waiting for approval.")
        return found

    def approve_reward(
        self, actor: Actor, reward: str | None = None, kid: str | None = None
    ) -> dict[str, Any]:
        """Approve the rewards that are waiting: all of them, one kid's, or one reward."""
        rules.need_parent(actor)
        with self._store.writing():
            return self._app.approve_rewards(actor, [r.id for r in self._asked(kid, reward)])

    def decline_reward(self, actor: Actor, reward: str, kid: str | None = None) -> dict[str, Any]:
        """Say not now to a reward."""
        rules.need_parent(actor)
        with self._store.writing():
            found = self._asked(kid, reward)
            if len(found) > 1:
                raise Invalid("More than one is waiting. Say which kid.")
            return self._app.decline_reward(actor, found[0].id)

    def adjust(self, actor: Actor, kid: str, points: int, reason: str) -> dict[str, Any]:
        """Add points, or correct a mistake."""
        rules.need_parent(actor)
        return self._app.adjust(actor, self.kid(kid), points, reason)
