"""Every action anyone can take.

Each one checks who is asking, checks the rules, saves everything or nothing, and
returns an action number that can be handed to `undo`.
"""

from __future__ import annotations

import json
import re
from contextlib import contextmanager
from dataclasses import asdict, replace
from datetime import UTC, date, datetime, timedelta
from typing import TYPE_CHECKING, Any

from . import rules, views
from .errors import Conflict, Invalid, NotAllowed, NotFound
from .model import (
    APPROVED,
    DECLINED,
    MISSED,
    OPEN,
    SKIPPED,
    SYSTEM,
    WAITING,
    WHO,
    Actor,
    Chore,
    Member,
    OpenTurn,
    Redemption,
    Reward,
    Turn,
)
from .schedule import DAY, Schedule

if TYPE_CHECKING:
    from collections.abc import Callable, Iterator, Sequence

    from .store import Store

MAX_POINTS = 100_000


class _Action:
    """One thing someone did: remembers the rows it changed, so it can be undone."""

    def __init__(self, store: Store, action_id: int, at: str) -> None:
        self.id = action_id
        self._store = store
        self._at = at
        self.changes: list[dict[str, Any]] = []

    def create(self, table: str, **values: Any) -> int:
        row_id = self._store.insert(table, **values)
        self.changes.append({"table": table, "id": row_id, "before": None, "rev": 1})
        return row_id

    def change(self, table: str, row_id: int, kids: Sequence[int] = (), **values: Any) -> None:
        before = self._store.raw(table, row_id)
        if before is None:
            raise NotFound("That no longer exists.")
        rev = before["rev"] + 1
        self._store.update(table, row_id, **values, rev=rev)
        if kids:
            self._store.set_turn_kids(row_id, kids)
        self.changes.append({"table": table, "id": row_id, "before": before, "rev": rev})

    def points(self, kid: int, delta: int, kind: str, **values: Any) -> None:
        if delta:
            self._store.insert(
                "ledger",
                member_id=kid,
                delta=delta,
                kind=kind,
                action_id=self.id,
                at=self._at,
                **values,
            )


class Service:
    """The core's front door."""

    def __init__(self, store: Store, now: Callable[[], datetime]) -> None:
        """`now` returns the current local time, with its time zone."""
        self.store = store
        self._now = now

    @property
    def today(self) -> date:
        """Today, in the family's time zone."""
        return self._now().date()

    # Plumbing

    @contextmanager
    def _act(self, actor: Actor, kind: str) -> Iterator[_Action]:
        """Open an action. Yesterday is always closed off before anything new happens."""
        with self.store.writing():
            self._close_days()
            with self._record(actor, kind) as action:
                yield action

    @contextmanager
    def _record(self, actor: Actor, kind: str) -> Iterator[_Action]:
        at = self._now().astimezone(UTC).isoformat(timespec="seconds")
        action_id = self.store.insert(
            "action", at=at, day=self.today, role=actor.role, member_id=actor.member_id, kind=kind
        )
        action = _Action(self.store, action_id, at)
        yield action
        self.store.update("action", action_id, changes=json.dumps(action.changes))
        if any(points < 0 for points in self.store.balances().values()):
            raise Conflict("Those points have already been spent.")

    def _chore(self, chore_id: int) -> Chore:
        chore = self.store.chores().get(chore_id)
        if chore is None:
            raise NotFound("That chore doesn't exist.")
        return chore

    def _kid(self, kid_id: int) -> Member:
        kid = self.store.members().get(kid_id)
        if kid is None or kid.role != "kid" or kid.archived:
            raise NotFound("That kid isn't in the family.")
        return kid

    def _turn(self, turn_id: int) -> Turn:
        found = self.store.turns("id = ?", (turn_id,))
        if not found:
            raise NotFound("That chore is no longer there. It may have been undone.")
        return found[0]

    def _open(self, chore: Chore, period: str, slot: int) -> OpenTurn | None:
        turns = self.store.recent_turns(chore.id).get(chore.id, [])
        pauses = self.store.pauses(chore.id)
        for item in rules.open_turns(chore, turns, pauses, self.today):
            if (item.period, item.slot) == (period, slot):
                return item
        return None

    def _need_open(self, chore_id: int, period: str, slot: int) -> tuple[Chore, OpenTurn]:
        chore = self._chore(chore_id)
        item = self._open(chore, period, slot)
        if item is None:
            raise Conflict("That can't be done today. It may already be done.")
        return chore, item

    def _store_turn(self, action: _Action, item: OpenTurn, **values: Any) -> int:
        """Save an open turn for the first time, or update it if it's already saved."""
        kids = values.pop("kids", ())
        if item.turn:
            action.change("turn", item.turn.id, kids, **values)
            return item.turn.id
        turn_id = action.create(
            "turn",
            chore_id=item.chore.id,
            period=item.period,
            slot=item.slot,
            due=item.due,
            closes=item.closes,
            **{"kid_id": item.kid_id, "points": item.chore.points, **values},
        )
        self.store.set_turn_kids(turn_id, kids)
        return turn_id

    # Doing chores

    def done(
        self, actor: Actor, chore_id: int, period: str, slot: int, kids: Sequence[int]
    ) -> dict[str, Any]:
        """Say a chore is done. For a shared one this also lets a late helper join in."""
        with self._act(actor, "done") as action:
            rules.may_act_for(actor, kids)
            chore = self._chore(chore_id)
            item = self._open(chore, period, slot)
            if item is None:
                turn_id = self._join(action, chore, period, slot, kids)
                return {"action": action.id, "turn": turn_id, "state": WAITING}
            if item.redo and item.turn and actor.role == "kid" and chore.who == "together":
                # They can only speak for themselves, but those who helped keep their share.
                kids = sorted({*kids, *item.turn.kids})
            rules.check_doers(actor, item, kids)
            state = WAITING if chore.needs_approval and not actor.parent else APPROVED
            late = item.due is not None and self.today > item.due
            if item.turn and item.redo:
                late = item.turn.late  # what counts is when they first did it
            turn_id = self._store_turn(
                action,
                item,
                kids=kids,
                state=state,
                points=chore.points,
                late=late,
                acted_on=self.today,
                done_at=self._now().astimezone(UTC).isoformat(timespec="seconds"),
                note=None,
                redo_on=None,
                decided_on=self.today if state == APPROVED else None,
            )
            if state == APPROVED:
                for kid in kids:
                    action.points(kid, chore.points, "chore", turn_id=turn_id)
            return {"action": action.id, "turn": turn_id, "state": state}

    def _join(
        self, action: _Action, chore: Chore, period: str, slot: int, kids: Sequence[int]
    ) -> int:
        found = self.store.turns(
            "chore_id = ? AND period = ? AND slot = ?", (chore.id, period, slot)
        )
        turn = found[0] if found else None
        if turn is None or turn.state != WAITING or chore.who != "together":
            raise Conflict("That can't be done today. It may already be done.")
        new = set(kids) - set(turn.kids)
        if not new:
            raise Conflict("They're already on this one.")
        if not new <= set(chore.kids):
            raise NotAllowed("This chore isn't for them.")
        action.change("turn", turn.id, sorted(new | set(turn.kids)))
        return turn.id

    def approve(
        self,
        actor: Actor,
        turn_ids: Sequence[int],
        thanks: str | None = None,
        kids: Sequence[int] | None = None,
    ) -> dict[str, Any]:
        """Approve one chore or several. `kids` corrects who did it, for a single one."""
        rules.need_parent(actor)
        if not turn_ids:
            raise Invalid("Nothing was chosen.")
        if kids is not None and len(turn_ids) != 1:
            raise Invalid("Choose who did it one chore at a time.")
        with self._act(actor, "approve") as action:
            for turn_id in dict.fromkeys(turn_ids):
                self._approve(action, self._turn(turn_id), thanks, kids)
            return {"action": action.id}

    def _approve(
        self,
        action: _Action,
        turn: Turn,
        thanks: str | None = None,
        kids: Sequence[int] | None = None,
    ) -> None:
        if turn.state != WAITING:
            raise Conflict("That isn't waiting for approval any more.")
        if kids is not None:
            chore = self._chore(turn.chore_id)
            if not kids or not set(kids) <= set(chore.kids) | set(turn.kids):
                raise Invalid("Choose who did it.")
            if chore.who != "together" and len(set(kids)) > 1:
                raise Invalid("Only one person can do this one.")
        doers = sorted(set(kids)) if kids is not None else list(turn.kids)
        words = _text(thanks, "The thank-you", 200, empty=True) or None
        action.change("turn", turn.id, doers, state=APPROVED, decided_on=self.today, thanks=words)
        for kid in doers:
            action.points(kid, turn.points, "chore", turn_id=turn.id)

    def thank(self, actor: Actor, turn_id: int, words: str) -> dict[str, Any]:
        """Add a thank-you to an approved chore. It shows on the wall."""
        rules.need_parent(actor)
        with self._act(actor, "thank") as action:
            if self._turn(turn_id).state != APPROVED:
                raise Conflict("Approve it first.")
            action.change(
                "turn", turn_id, thanks=_text(words, "The thank-you", 200), decided_on=self.today
            )
            return {"action": action.id}

    def redo(self, actor: Actor, turn_id: int, note: str = "") -> dict[str, Any]:
        """Send a chore back. It's still worth full points."""
        rules.need_parent(actor)
        with self._act(actor, "redo") as action:
            if self._turn(turn_id).state != WAITING:
                raise Conflict("That isn't waiting for approval any more.")
            words = _text(note, "The note", 200, empty=True) or None
            action.change("turn", turn_id, state=OPEN, note=words, redo_on=self.today)
            return {"action": action.id}

    def skip(self, actor: Actor, chore_id: int, period: str, slot: int) -> dict[str, Any]:
        """Let everyone off this one. Nobody gains or loses anything."""
        rules.need_parent(actor)
        with self._act(actor, "skip") as action:
            _, item = self._need_open(chore_id, period, slot)
            turn_id = self._store_turn(
                action, item, state=SKIPPED, acted_on=self.today, redo_on=None
            )
            return {"action": action.id, "turn": turn_id}

    def hand_over(
        self, actor: Actor, chore_id: int, period: str, slot: int, kid: int
    ) -> dict[str, Any]:
        """Give this one turn to a particular kid. Later turns aren't affected."""
        rules.need_parent(actor)
        with self._act(actor, "hand_over") as action:
            chore, item = self._need_open(chore_id, period, slot)
            if chore.who not in ("turns", "anyone") or item.redo:
                raise Conflict("That one can't be handed to someone else.")
            if kid not in chore.kids:
                raise NotAllowed("This chore isn't for them.")
            turn_id = self._store_turn(action, item, state=OPEN, kid_id=kid)
            return {"action": action.id, "turn": turn_id}

    # Rewards and points

    def ask(self, actor: Actor, reward_id: int, kid: int) -> dict[str, Any]:
        """Ask for a reward. The points are set aside straight away."""
        with self._act(actor, "ask") as action:
            rules.may_act_for(actor, [kid])
            self._kid(kid)
            reward = self._reward(reward_id)
            asked = self.store.redemptions("reward_id = ?", (reward_id,))
            rules.check_ask(reward, kid, self.store.balances()[kid], asked, self.today)
            state = WAITING if reward.needs_approval and not actor.parent else APPROVED
            redemption_id = action.create(
                "redemption",
                reward_id=reward_id,
                member_id=kid,
                cost=reward.cost,
                state=state,
                asked_on=self.today,
                decided_on=self.today if state == APPROVED else None,
            )
            action.points(kid, -reward.cost, "reward", redemption_id=redemption_id)
            return {"action": action.id, "redemption": redemption_id, "state": state}

    def _reward(self, reward_id: int) -> Reward:
        reward = self.store.rewards().get(reward_id)
        if reward is None or reward.archived:
            raise NotFound("That reward isn't available.")
        return reward

    def _asked(self, redemption_id: int) -> Redemption:
        found = self.store.redemptions("id = ?", (redemption_id,))
        if not found:
            raise NotFound("That request is no longer there. It may have been undone.")
        if found[0].state != WAITING:
            raise Conflict("That isn't waiting for approval any more.")
        return found[0]

    def approve_rewards(self, actor: Actor, redemption_ids: Sequence[int]) -> dict[str, Any]:
        """Approve one reward or several."""
        rules.need_parent(actor)
        if not redemption_ids:
            raise Invalid("Nothing was chosen.")
        with self._act(actor, "approve_reward") as action:
            for redemption_id in dict.fromkeys(redemption_ids):
                asked = self._asked(redemption_id)
                action.change("redemption", asked.id, state=APPROVED, decided_on=self.today)
            return {"action": action.id}

    def decline_reward(self, actor: Actor, redemption_id: int) -> dict[str, Any]:
        """Say not now. All the points go back."""
        rules.need_parent(actor)
        with self._act(actor, "decline_reward") as action:
            asked = self._asked(redemption_id)
            action.change("redemption", asked.id, state=DECLINED, decided_on=self.today)
            action.points(asked.member_id, asked.cost, "refund", redemption_id=asked.id)
            return {"action": action.id}

    def set_goal(self, actor: Actor, kid: int, reward_id: int | None) -> None:
        """Choose the reward a kid is saving for."""
        with self.store.writing():
            rules.may_act_for(actor, [kid])
            self._kid(kid)
            if reward_id is not None:
                self._reward(reward_id)
            self.store.update("member", kid, goal_id=reward_id)

    def adjust(self, actor: Actor, kid: int, delta: int, reason: str) -> dict[str, Any]:
        """Add points, or correct a mistake. Always needs a reason."""
        rules.need_parent(actor)
        _whole(delta, "Points", -MAX_POINTS, MAX_POINTS)
        if delta == 0:
            raise Invalid("Choose how many points.")
        words = _text(reason, "The reason", 200)
        with self._act(actor, "adjust") as action:
            self._kid(kid)
            action.points(kid, delta, "adjust", note=words)
            return {"action": action.id}

    # Undo

    def _latest(self, actor: Actor) -> int:
        """Return the last thing this actor did that can still be undone."""
        found = self.store.one(
            """SELECT MAX(id) FROM action WHERE role = ? AND member_id IS ? AND undone_by IS NULL
            AND (changes != '[]' OR kind = 'adjust') AND kind != 'undo'""",
            (actor.role, actor.member_id),
        )
        if found is None:
            raise NotFound("There's nothing to undo.")
        return int(found)

    def undo_done(self, actor: Actor, turn_id: int) -> dict[str, Any]:
        """Say a chore isn't done after all."""
        with self.store.writing():
            for row in self.store.rows(
                "SELECT id, changes FROM action WHERE kind = 'done' AND undone_by IS NULL"
                " ORDER BY id DESC LIMIT 500"
            ):
                if any(c["table"] == "turn" and c["id"] == turn_id for c in json.loads(row[1])):
                    return self.undo(actor, row[0])
            raise NotFound("There's nothing to undo.")

    def undo(self, actor: Actor, action_id: int | None = None) -> dict[str, Any]:
        """Put things back as they were before an action, points included.

        Without a number, it's the last thing this person did.
        """
        with self._act(actor, "undo") as action:
            if action_id is None:
                action_id = self._latest(actor)
            found = self.store.rows("SELECT * FROM action WHERE id = ?", (action_id,))
            old = found[0] if found else None
            if old is None or old["kind"] in ("undo", "start"):
                raise NotFound("There's nothing to undo.")
            if old["undone_by"] is not None:
                raise Conflict("That has already been undone.")
            if not actor.parent:
                own = (old["role"], old["member_id"]) == (actor.role, actor.member_id)
                if not own or old["day"] != self.today.isoformat():
                    raise NotAllowed("Ask a parent to undo that.")
            for change in reversed(json.loads(old["changes"])):
                row = self.store.raw(change["table"], change["id"])
                if row is None or row["rev"] != change["rev"]:
                    raise Conflict("Something has happened since, so that can't be undone.")
                self.store.put_raw(change["table"], change["id"], change["before"])
            for entry in self.store.rows("SELECT * FROM ledger WHERE action_id = ?", (action_id,)):
                action.points(
                    entry["member_id"],
                    -entry["delta"],
                    "undo",
                    turn_id=entry["turn_id"],
                    redemption_id=entry["redemption_id"],
                )
            self.store.update("action", action_id, undone_by=action.id)
            return {"action": action.id}

    # The passing of days

    def rollover(self) -> bool:
        """Close off the days that have passed. Returns whether anything was due.

        Safe to call at any time and any number of times. Nothing depends on it being
        called at midnight: after a week offline, one call catches up.
        """
        with self.store.writing():
            return self._close_days()

    def _close_days(self) -> bool:
        saved = self.store.setting("closed_up_to")
        today = self.today
        if saved is not None and date.fromisoformat(saved) >= today:
            return False
        self.store.set_setting("closed_up_to", today.isoformat())
        if saved is None:
            return False
        since = date.fromisoformat(saved)
        turns = self.store.recent_turns()
        for chore in self.store.chores().values():
            pauses = self.store.pauses(chore.id)
            mine = turns.get(chore.id, [])
            for window, slot, kid, handed in rules.newly_missed(chore, mine, pauses, since, today):
                if handed:
                    self.store.update("turn", handed.id, state=MISSED, rev=handed.rev + 1)
                    continue
                self.store.insert(
                    "turn",
                    chore_id=chore.id,
                    period=window.period,
                    slot=slot,
                    kid_id=kid,
                    due=window.due,
                    closes=window.closes,
                    state=MISSED,
                    points=chore.points,
                )
            for turn in mine:
                if turn.state == OPEN and turn.redo_on and rules.expired(turn, pauses, today):
                    state = SKIPPED if chore.bonus else MISSED  # a bonus is never missed
                    self.store.update("turn", turn.id, state=state, rev=turn.rev + 1)
                elif self._auto_approves(chore, turn):
                    with self._record(SYSTEM, "auto_approve") as action:
                        self._approve(action, turn)
        return True

    def _auto_approves(self, chore: Chore, turn: Turn) -> bool:
        days = chore.auto_approve_days
        if turn.state != WAITING or days is None or turn.acted_on is None:
            return False
        return turn.acted_on + days * DAY <= self.today

    # Setting things up

    def actor_for(self, ha_user_id: str | None) -> Actor:
        """Return who a signed-in Home Assistant user is here."""
        actor = self.logins().get(ha_user_id) if ha_user_id else None
        if actor is None:
            raise NotAllowed("This login isn't linked to anyone in ChoreControl.")
        return actor

    def set_screens(self, actor: Actor, ha_user_ids: Sequence[str]) -> None:
        """Choose which logins are shared family screens."""
        rules.need_parent(actor)
        with self.store.writing():
            linked = {m.ha_user_id for m in self.store.members().values() if not m.archived}
            if linked & set(ha_user_ids):
                raise Invalid("That login already belongs to someone in the family.")
            self.store.set_setting("screens", sorted(set(ha_user_ids)))

    def set_reminder(self, actor: Actor, at: str | None) -> None:
        """Choose when phones get the daily reminder, such as "17:30", or never."""
        rules.need_parent(actor)
        if at is not None and not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", at):
            raise Invalid("Choose a time.")
        with self.store.writing():
            self.store.set_setting("reminder", at)

    def save_member(
        self, actor: Actor, member_id: int | None = None, points: int = 0, **values: Any
    ) -> int:
        """Add or change a person. `points` is a new kid's starting balance."""
        rules.need_parent(actor)
        _known(values, ("name", "role", "color", "avatar", "ha_user_id", "notify"))
        if member_id is None or "name" in values:
            values["name"] = _text(values.get("name"), "The name", 60)
        if values.get("notify") is not None:
            _text(values["notify"], "The phone", 100)
        login = values.get("ha_user_id")
        with self._act(actor, "start" if member_id is None else "save_member") as action:
            members = self.store.members()
            if any(m.ha_user_id == login for m in members.values() if m.id != member_id and login):
                raise Invalid("That login already belongs to someone in the family.")
            if login and login in (self.store.setting("screens") or []):
                raise Invalid("That login is a shared family screen.")
            if member_id is not None:
                if member_id not in members:
                    raise NotFound("That person doesn't exist.")
                if values.get("role", members[member_id].role) != members[member_id].role:
                    raise Invalid("Someone can't change between parent and kid.")
                if values:
                    self.store.update("member", member_id, **values)
                return member_id
            if values.get("role") not in ("parent", "kid"):
                raise Invalid("Choose parent or kid.")
            _whole(points, "Starting points", 0, MAX_POINTS)
            if points and values["role"] != "kid":
                raise Invalid("Only kids have points.")
            new_id = self.store.insert("member", **values)
            action.points(new_id, points, "start")
            return new_id

    def archive_member(self, actor: Actor, member_id: int) -> None:
        """Remove someone, keeping their history."""
        rules.need_parent(actor)
        with self._act(actor, "archive_member"):
            member = self.store.members().get(member_id)
            if member is None:
                raise NotFound("That person doesn't exist.")
            if member_id == actor.member_id:
                raise Invalid("You can't remove yourself.")
            self.store.update("member", member_id, archived=1, ha_user_id=None)
            for chore in self.store.chores().values():
                if member_id in chore.kids:
                    self._set_kids(chore.id, [k for k in chore.kids if k != member_id])

    def _set_kids(self, chore_id: int, kids: Sequence[int]) -> None:
        self.store.set_chore_kids(chore_id, kids)
        self._forget_hand_overs(chore_id)

    def _forget_hand_overs(self, chore_id: int) -> None:
        """Drop one-off hand-overs, which no longer fit once the chore has changed."""
        self.store.run(
            "DELETE FROM turn WHERE chore_id = ? AND state = 'open' AND redo_on IS NULL",
            (chore_id,),
        )

    def save_chore(
        self,
        actor: Actor,
        chore_id: int | None = None,
        *,
        kids: Sequence[int] | None = None,
        schedule: Schedule | dict[str, Any] | None = None,
        **values: Any,
    ) -> int:
        """Add or change a chore. Changing one never leaves old dates behind."""
        rules.need_parent(actor)
        _known(
            values,
            (
                "name",
                "description",
                "icon",
                "who",
                "points",
                "needs_approval",
                "auto_approve_days",
                "bonus",
            ),
        )
        if isinstance(schedule, dict):
            schedule = Schedule.from_dict(schedule)
        self._check_chore(values, new=chore_id is None)
        with self._act(actor, "save_chore"):
            old = None if chore_id is None else self._chore(chore_id)
            if old is None and (schedule is None or kids is None):
                raise Invalid("Choose who does it and when.")
            if kids is not None:
                if not kids or len(set(kids)) != len(kids):
                    raise Invalid("Choose at least one kid.")
                for kid in kids:
                    self._kid(kid)
            moved = schedule is not None and (
                old is None or _dates_only(schedule) != _dates_only(old.schedule)
            )
            if schedule is not None:
                if moved and self._already_over(schedule):
                    raise Invalid("That date has already passed.")
                values["schedule"] = schedule
            if moved or (old and values.get("who", old.who) != old.who):
                values["since"] = self.today
            if old is None:
                chore_id = self.store.insert("chore", **values)
            elif values:
                self.store.update("chore", old.id, **values)
            assert chore_id is not None
            if kids is not None and (old is None or tuple(kids) != old.kids):
                self._set_kids(chore_id, kids)
            elif "since" in values:
                self._forget_hand_overs(chore_id)
            return chore_id

    @staticmethod
    def _check_chore(values: dict[str, Any], new: bool) -> None:
        if new or "name" in values:
            values["name"] = _text(values.get("name"), "The name", 100)
        if (new or "who" in values) and values.get("who") not in WHO:
            raise Invalid("Choose who does it.")
        if new or "points" in values:
            _whole(values.get("points"), "Points", 0, MAX_POINTS)
        if values.get("auto_approve_days") is not None:
            _whole(values["auto_approve_days"], "Days before approving", 1, 365)

    def _already_over(self, schedule: Schedule) -> bool:
        if schedule.until and schedule.until < self.today:
            return True
        if schedule.kind != "once" or schedule.late is None:
            return False
        return schedule.start + schedule.late * DAY < self.today

    def archive_chore(self, actor: Actor, chore_id: int, archived: bool = True) -> None:
        """Delete a chore, keeping its history and points. Pass False to bring it back."""
        rules.need_parent(actor)
        with self._act(actor, "archive_chore"):
            chore = self._chore(chore_id)
            if chore.archived != archived:
                self._forget_hand_overs(chore_id)
                since = chore.since if archived else self.today
                self.store.update("chore", chore_id, archived=archived, since=since)

    def pause_chore(self, actor: Actor, chore_id: int) -> None:
        """Stop asking for a chore until it's resumed."""
        rules.need_parent(actor)
        with self._act(actor, "pause_chore"):
            self._chore(chore_id)
            if not self._open_pauses(chore_id):
                self.store.insert("pause", chore_id=chore_id, first_day=self.today)

    def resume_chore(self, actor: Actor, chore_id: int) -> None:
        """Start asking for a chore again. Nothing counts as missed meanwhile."""
        rules.need_parent(actor)
        with self._act(actor, "resume_chore"):
            self._chore(chore_id)
            for pause_id, first in self._open_pauses(chore_id):
                self._end_pause(pause_id, first)

    def _open_pauses(self, chore_id: int) -> list[tuple[int, date]]:
        found = self.store.rows(
            "SELECT id, first_day FROM pause WHERE chore_id = ? AND last_day IS NULL", (chore_id,)
        )
        return [(r[0], date.fromisoformat(r[1])) for r in found]

    def _end_pause(self, pause_id: int, first: date) -> None:
        """Make today the first day back."""
        if first >= self.today:
            self.store.run("DELETE FROM pause WHERE id = ?", (pause_id,))
        else:
            self.store.update("pause", pause_id, last_day=self.today - DAY)

    def add_holiday(self, actor: Actor, first: date, last: date) -> int:
        """Give the whole family days off, from today or later."""
        rules.need_parent(actor)
        if first < self.today:
            raise Invalid("A holiday can't start in the past.")
        if last < first:
            raise Invalid("The last day is before the first.")
        with self._act(actor, "add_holiday"):
            return self.store.insert("pause", first_day=first, last_day=last)

    def end_holiday(self, actor: Actor, holiday_id: int) -> None:
        """Cancel a holiday, or end it early so that today is the first day back."""
        rules.need_parent(actor)
        with self._act(actor, "end_holiday"):
            found = self.store.rows(
                "SELECT first_day, last_day FROM pause WHERE id = ? AND chore_id IS NULL",
                (holiday_id,),
            )
            if not found:
                raise NotFound("That holiday doesn't exist.")
            if date.fromisoformat(found[0][1]) < self.today:
                raise Conflict("That holiday is already over.")
            self._end_pause(holiday_id, date.fromisoformat(found[0][0]))

    def save_reward(self, actor: Actor, reward_id: int | None = None, **values: Any) -> int:
        """Add or change a reward. Requests already made keep their price."""
        rules.need_parent(actor)
        limits = ("cooldown_days", "max_per_kid", "max_total")
        _known(values, ("name", "description", "icon", "cost", "needs_approval", *limits))
        if reward_id is None or "name" in values:
            values["name"] = _text(values.get("name"), "The name", 100)
        if reward_id is None or "cost" in values:
            _whole(values.get("cost"), "The cost", 0, MAX_POINTS)
        for name in limits:
            if values.get(name) is not None:
                low = 0 if name == "cooldown_days" else 1
                _whole(values[name], "Limits", low, MAX_POINTS)
        with self._act(actor, "save_reward"):
            if reward_id is None:
                return self.store.insert("reward", **values)
            if reward_id not in self.store.rewards():
                raise NotFound("That reward doesn't exist.")
            if values:
                self.store.update("reward", reward_id, **values)
            return reward_id

    def archive_reward(self, actor: Actor, reward_id: int, archived: bool = True) -> None:
        """Take a reward away, keeping its history. Pass False to bring it back."""
        rules.need_parent(actor)
        with self._act(actor, "archive_reward"):
            if reward_id not in self.store.rewards():
                raise NotFound("That reward doesn't exist.")
            self.store.update("reward", reward_id, archived=archived)
            if archived:
                self.store.run("UPDATE member SET goal_id = NULL WHERE goal_id = ?", (reward_id,))

    def export(self, actor: Actor) -> dict[str, Any]:
        """Return all the data, for safe keeping."""
        rules.need_parent(actor)
        return self.store.export()

    def load(self, actor: Actor, data: dict[str, Any]) -> None:
        """Replace all the data with an export. The days in between aren't held against anyone."""
        rules.need_parent(actor)
        self.store.load(data)
        self.store.set_setting("closed_up_to", self.today.isoformat())

    # Looking

    def board(self, actor: Actor) -> dict[str, Any]:
        """Return everything the Today screens show. Kids aren't sent the parents' lists."""
        self.rollover()
        with self.store.reading():
            board = views.board(self.store, self.today)
        return views.for_actor(board, actor)

    def upcoming(self, days: int = 7) -> list[dict[str, Any]]:
        """Return what's coming, one entry per chore and date, starting tomorrow."""
        return self.calendar(self.today + DAY, self.today + timedelta(days=days))

    def calendar(self, first: date, last: date) -> list[dict[str, Any]]:
        """Return what's due between two days and not done yet. Nothing before today."""
        with self.store.reading():
            return views.upcoming(self.store, max(first, self.today) - DAY, last)

    def rewards(self) -> list[dict[str, Any]]:
        """Return the rewards on offer."""
        return [asdict(r) for r in self.store.rewards().values() if not r.archived]

    def household(self, actor: Actor) -> dict[str, Any]:
        """Return everything a parent can change, archived things included."""
        rules.need_parent(actor)
        with self.store.reading():
            return views.household(self.store, self.today)

    def history(
        self, actor: Actor, kid: int, before: int | None = None, count: int = 30
    ) -> dict[str, Any]:
        """Return how a kid's points came and went, newest first, a page at a time."""
        rules.need_parent(actor)
        with self.store.reading():
            self._kid(kid)
            return views.history(self.store, kid, before, count)

    def logins(self) -> dict[str, Actor]:
        """Return who each linked Home Assistant user is."""
        with self.store.reading():
            found = {
                m.ha_user_id: Actor(m.role, m.id)
                for m in self.store.members().values()
                if m.ha_user_id and not m.archived
            }
            return found | {login: Actor("screen") for login in self.store.setting("screens") or []}

    def reach(self) -> tuple[tuple[Member, ...], str | None]:
        """Return the people notifications can go to, and when the daily reminder is."""
        with self.store.reading():
            people = tuple(m for m in self.store.members().values() if not m.archived)
            return people, self.store.setting("reminder")

    def describe(self, action_id: int) -> dict[str, Any] | None:
        """Return an action in words that events and notifications can use."""
        with self.store.reading():
            return views.describe(self.store, action_id)

    def preview(
        self, schedule: Schedule | dict[str, Any], who: str, kids: Sequence[int], count: int = 6
    ) -> list[dict[str, Any]]:
        """Return the next dates a chore would have, using the real schedule."""
        if isinstance(schedule, dict):
            schedule = Schedule.from_dict(schedule)
        return views.preview(schedule, who, kids, self.today, count)


def _dates_only(schedule: Schedule) -> Schedule:
    return replace(schedule, early=0, late=0)


def _known(values: dict[str, Any], names: Sequence[str]) -> None:
    unknown = set(values) - set(names)
    if unknown:
        raise Invalid(f"Unknown: {', '.join(sorted(unknown))}.")


def _text(value: Any, what: str, longest: int, empty: bool = False) -> str:
    if value is None:
        value = ""
    if not isinstance(value, str):
        raise Invalid(f"{what} must be text.")
    words: str = value.strip()
    if not words and not empty:
        raise Invalid(f"{what} can't be empty.")
    if len(words) > longest:
        raise Invalid(f"{what} is too long.")
    return words


def _whole(value: Any, what: str, low: int, high: int) -> None:
    if not isinstance(value, int) or isinstance(value, bool) or not low <= value <= high:
        raise Invalid(f"{what} must be a whole number from {low} to {high}.")
