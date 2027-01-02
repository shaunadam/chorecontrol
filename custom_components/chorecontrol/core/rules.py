"""What is open, for whom, and who may do what.

Plain functions: everything they need is passed in, and they change nothing.
"""

from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING

from .errors import Conflict, Invalid, NotAllowed
from .model import (
    DECLINED,
    OPEN,
    SHARED,
    WAITING,
    Actor,
    Chore,
    OpenTurn,
    Redemption,
    Reward,
    Turn,
)
from .schedule import DAY, Pauses, Window, windows

if TYPE_CHECKING:
    from collections.abc import Iterator, Sequence


def slots(chore: Chore) -> tuple[int, ...]:
    """Return the separate copies of each occurrence: one per kid, or one shared."""
    if not chore.kids:
        return ()
    return chore.kids if chore.who == "each" else (SHARED,)


def rotation(chore: Chore, index: int) -> int:
    """Return whose turn the index-th occurrence is."""
    return chore.kids[index % len(chore.kids)]


def owner(chore: Chore, slot: int, index: int) -> int | None:
    """Return the kid an occurrence belongs to; None if it's up for grabs."""
    if chore.who == "each":
        return slot
    return rotation(chore, index) if chore.who == "turns" else None


def open_turns(chore: Chore, turns: Sequence[Turn], pauses: Pauses, today: date) -> list[OpenTurn]:
    """Return everything about this chore that can be done today."""
    if chore.archived or pauses.off(today):
        return []
    out = [
        OpenTurn(chore, t.period, t.slot, t.kid_id, t.due, redo_closes(t, pauses), t)
        for t in turns
        if t.state == OPEN and t.redo_on and not expired(t, pauses, today)
    ]
    for slot in slots(chore):
        mine = [t for t in turns if t.slot == slot or SHARED in (t.slot, slot)]
        if chore.schedule.dated:
            out += _dated(chore, slot, mine, pauses, today)
        else:
            out += _rolling(chore, slot, mine, pauses, today)
    return out


def _dated(
    chore: Chore, slot: int, turns: Sequence[Turn], pauses: Pauses, today: date
) -> Iterator[OpenTurn]:
    now, following = around(chore, pauses, today)
    stored = {t.period: t for t in turns}
    for window in (now, following):
        if window is None:
            continue
        turn = stored.get(window.period)
        if turn is None or (turn.state == OPEN and not turn.redo_on):
            kid = turn.kid_id if turn else owner(chore, slot, window.index)
            yield OpenTurn(chore, window.period, slot, kid, window.due, window.closes, turn)
            return  # the next one waits until this one is done


def around(chore: Chore, pauses: Pauses, today: date) -> tuple[Window | None, Window | None]:
    """Return the occurrence due by today if still open, and the next if it can be early."""
    now = following = None
    for window in windows(chore.schedule, pauses, today):
        if window.due > today:
            following = window if window.opens <= today else None
            break
        now = window
    if now and ((now.closes is not None and now.closes < today) or _older(chore, now)):
        now = None
    return now, following


def _older(chore: Chore, window: Window) -> bool:
    """Whether this fell due under an earlier definition of the chore."""
    return chore.schedule.kind == "repeat" and window.due < chore.since


def _rolling(
    chore: Chore, slot: int, turns: Sequence[Turn], pauses: Pauses, today: date
) -> Iterator[OpenTurn]:
    """Open turns for a chore that counts from the last time it was done."""
    s = chore.schedule
    numbers = [int(t.period[1:]) for t in turns if t.period.startswith("#")]
    number = max(numbers, default=-1) + 1
    last = max(turns, key=lambda t: (t.acted_on or date.min, t.id), default=None)
    handed = None
    if last and last.state == OPEN:
        if last.redo_on:
            return
        handed, number = last, int(last.period[1:])
        earlier = [t for t in turns if t is not last]
        last = max(earlier, key=lambda t: (t.acted_on or date.min, t.id), default=None)
    if last is None:
        ready: date | None = s.start
    elif s.gap is None or last.acted_on is None:
        return
    else:
        ready = last.acted_on + s.gap * DAY
    if ready is None or (s.until and ready > s.until):
        return
    due = pauses.next_on(ready) if s.kind == "after" else None
    opens = due - s.early * DAY if due else ready
    if (s.kind == "after" and due is None) or today < opens:
        return
    kid = handed.kid_id if handed else owner(chore, slot, number)
    if not handed and chore.who == "turns" and last and last.kid_id in chore.kids:
        kid = chore.kids[(chore.kids.index(last.kid_id) + 1) % len(chore.kids)]
    yield OpenTurn(chore, f"#{number}", slot, kid, due, None, handed)


def redo_closes(turn: Turn, pauses: Pauses) -> date | None:
    """Return the last day to redo something: at least the end of the next day."""
    if turn.closes is None or turn.redo_on is None:
        return None
    extra = pauses.days_after(turn.redo_on, 1)
    return None if extra is None else max(turn.closes, extra)


def expired(turn: Turn, pauses: Pauses, today: date) -> bool:
    """Whether the time to redo something has run out."""
    closes = redo_closes(turn, pauses)
    return closes is not None and closes < today


def newly_missed(
    chore: Chore, turns: Sequence[Turn], pauses: Pauses, since: date, today: date
) -> Iterator[tuple[Window, int, int | None, Turn | None]]:
    """Yield what closed without being done, from `since` up to yesterday."""
    if chore.archived or chore.bonus or not chore.schedule.dated:
        return
    for window in windows(chore.schedule, pauses, since):
        if window.due >= today:
            return
        if window.closes is None or not since <= window.closes < today or _older(chore, window):
            continue
        for slot in slots(chore):
            rows = [
                t
                for t in turns
                if t.period == window.period and (t.slot == slot or SHARED in (t.slot, slot))
            ]
            handed = next((t for t in rows if t.state == OPEN and not t.redo_on), None)
            if not rows or handed:
                kid = handed.kid_id if handed else owner(chore, slot, window.index)
                yield window, slot, kid, handed


# Who may do what


def need_parent(actor: Actor) -> None:
    """Refuse anyone but a parent."""
    if not actor.parent:
        raise NotAllowed("Only a parent can do that.")


def may_act_for(actor: Actor, kids: Sequence[int]) -> None:
    """Refuse a kid acting for someone else. Parents and the wall may act for anyone."""
    if not actor.parent and actor.role not in ("kid", "screen"):
        raise NotAllowed("This login can't do that.")
    if actor.role == "kid" and list(kids) != [actor.member_id]:
        raise NotAllowed("You can only do that for yourself.")


def check_doers(actor: Actor, item: OpenTurn, kids: Sequence[int]) -> None:
    """Refuse kids who can't be the ones who did this turn."""
    chore = item.chore
    allowed = set(chore.kids) | set(item.turn.kids if item.turn else ())
    if not kids or len(set(kids)) != len(kids):
        raise Invalid("Choose who did it.")
    if not set(kids) <= allowed:
        raise NotAllowed("This chore isn't for them.")
    if chore.who != "together" and len(kids) > 1:
        raise Invalid("Only one person can do this one.")
    mine = item.kid_id is None or kids[0] == item.kid_id
    if chore.who == "each" and not mine:
        raise NotAllowed("That's someone else's copy of this chore.")
    if chore.who in ("turns", "anyone") and not mine and not actor.parent:
        raise NotAllowed("It's someone else's turn.")


def reward_state(
    reward: Reward, kid_id: int, balance: int, asked: Sequence[Redemption], today: date
) -> tuple[str, str]:
    """Return whether a kid can have a reward now, and why not in words.

    The first part is ready, asked, gone, resting or short.
    """
    counted = [r for r in asked if r.state != DECLINED]
    own = [r for r in counted if r.member_id == kid_id]
    if any(r.state == WAITING for r in own):
        return "asked", "You've already asked for this."
    if reward.max_total is not None and len(counted) >= reward.max_total:
        return "gone", "There are none of these left."
    if reward.max_per_kid is not None and len(own) >= reward.max_per_kid:
        return "gone", "You've had this as many times as it allows."
    if own and reward.cooldown_days:
        days = (own[-1].asked_on - today).days + reward.cooldown_days
        if days > 0:
            return "resting", f"You can get this again in {days} day{'' if days == 1 else 's'}."
    if balance < reward.cost:
        return "short", f"{reward.cost - balance} more points to go."
    return "ready", ""


def check_ask(
    reward: Reward, kid_id: int, balance: int, asked: Sequence[Redemption], today: date
) -> None:
    """Refuse a reward that can't be had right now, saying why."""
    state, why = reward_state(reward, kid_id, balance, asked, today)
    if state != "ready":
        raise Conflict(why)
