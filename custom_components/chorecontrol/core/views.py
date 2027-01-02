"""What the screens show. Reads only.

Timing comes back as a code, and each screen chooses its own words: a parent sees
"1 day overdue" where a kid sees "from yesterday".
"""

from __future__ import annotations

import json
from dataclasses import asdict, replace
from datetime import date
from itertools import islice
from typing import TYPE_CHECKING, Any

from . import rules
from .model import APPROVED, MISSED, OPEN, SHARED, WAITING, Actor, Chore, OpenTurn, Turn
from .schedule import DAY, Pauses, Schedule, windows

if TYPE_CHECKING:
    from collections.abc import Sequence

    from .model import Redemption, Reward
    from .store import Store

PARENTS_ONLY = ("chores_to_check", "rewards_to_ok", "slipped", "coming_up")
COMING_UP = 7 * DAY


def timing(item: OpenTurn, today: date) -> str:
    """Return redo, anytime, early, today or late."""
    if item.redo:
        return "redo"
    if item.due is None:
        return "anytime"
    if item.due == today:
        return "today"
    return "early" if item.due > today else "late"


def _optional(chore: Chore) -> bool:
    return chore.bonus or chore.schedule.kind == "anytime"


def _item(item: OpenTurn, today: date) -> dict[str, Any]:
    chore = item.chore
    return {
        **item.key,
        "name": chore.name,
        "description": chore.description,
        "icon": chore.icon,
        "who": chore.who,
        "kids": list(chore.kids),
        "doers": list(item.turn.kids) if item.turn and item.redo else [],
        "points": chore.points,
        "needs_approval": chore.needs_approval,
        "timing": timing(item, today),
        "due": item.due.isoformat() if item.due else None,
        "closes": item.closes.isoformat() if item.closes else None,
        "note": item.turn.note if item.turn else None,
        "bonus": _optional(chore),
    }


def _stored(turn: Turn, chore: Chore) -> dict[str, Any]:
    return {
        "turn_id": turn.id,
        "chore_id": turn.chore_id,
        "period": turn.period,
        "slot": turn.slot,
        "name": chore.name,
        "icon": chore.icon,
        "who": chore.who,
        "kids": list(turn.kids),
        "could_join": [k for k in chore.kids if k not in turn.kids]
        if chore.who == "together"
        else [],
        "points": turn.points,
        "state": turn.state,
        "late": turn.late,
        "done_on": turn.acted_on.isoformat() if turn.acted_on else None,
        "done_at": turn.done_at,
        "thanks": turn.thanks,
    }


def _reward_state(
    reward: Reward, kid: int, balance: int, redeemed: Sequence[Redemption], today: date
) -> dict[str, str]:
    mine = [r for r in redeemed if r.reward_id == reward.id]
    state, why = rules.reward_state(reward, kid, balance, mine, today)
    return {"state": state, "why": why}


def board(store: Store, today: date) -> dict[str, Any]:
    """Return the whole family's day."""
    chores, members, balances = store.chores(), store.members(), store.balances()
    recent = store.recent_turns()
    rewards = store.rewards()
    items = [
        item
        for chore in chores.values()
        for item in rules.open_turns(chore, recent.get(chore.id, []), store.pauses(chore.id), today)
    ]
    items.sort(key=lambda i: (i.due or date.max, i.chore.id))
    turns = [t for found in recent.values() for t in found]
    waiting = [t for t in turns if t.state == WAITING]
    redeemed = store.redemptions()
    asked = [r for r in redeemed if r.state == WAITING]
    offered = [r for r in rewards.values() if not r.archived]
    offered.sort(key=lambda r: (r.cost, r.name))
    kids = []
    for kid in members.values():
        if kid.role != "kid" or kid.archived:
            continue
        own = [
            i for i in items if (kid.id in i.turn.kids if i.turn and i.redo else i.kid_id == kid.id)
        ]
        needed = [i for i in own if i.redo or not _optional(i.chore)]
        todo = [i for i in needed if i.redo or (i.due is not None and i.due <= today)]
        done = [
            t
            for t in turns
            if kid.id in t.kids
            and (t.state == WAITING or (t.state == APPROVED and t.acted_on == today))
        ]
        finished = sum(t.acted_on == today and not _optional(chores[t.chore_id]) for t in done)
        goal = rewards.get(kid.goal_id or 0)
        kids.append(
            {
                "id": kid.id,
                "name": kid.name,
                "color": kid.color,
                "avatar": kid.avatar,
                "points": balances[kid.id],
                "on_the_way": sum(t.points for t in done if t.state == WAITING),
                "goal": {"id": goal.id, "name": goal.name, "cost": goal.cost} if goal else None,
                "finished": finished,
                "total": finished + len(todo),
                "todo": [_item(i, today) for i in todo],
                "early": [_item(i, today) for i in needed if i not in todo],
                "bonus": [_item(i, today) for i in own if i not in needed],
                "done": [_stored(t, chores[t.chore_id]) for t in done],
                "rewards": {
                    r.id: _reward_state(r, kid.id, balances[kid.id], redeemed, today)
                    for r in offered
                },
                "thanks": [
                    {"words": t.thanks, "name": chores[t.chore_id].name}
                    for t in turns
                    if t.thanks
                    and kid.id in t.kids
                    and t.decided_on is not None
                    and t.decided_on >= today - DAY
                ],
            }
        )
    return {
        "today": today.isoformat(),
        "holiday": store.pauses(None).off(today),
        "kids": kids,
        "rewards": [
            {k: getattr(r, k) for k in ("id", "name", "description", "icon", "cost")}
            for r in offered
        ],
        "coming_up": [e for e in upcoming(store, today, today + COMING_UP) if not e["every_day"]],
        "up_for_grabs": [_item(i, today) for i in items if i.kid_id is None and not i.redo],
        "can_join": [
            _stored(t, chores[t.chore_id])
            for t in waiting
            if chores[t.chore_id].who == "together" and set(chores[t.chore_id].kids) - set(t.kids)
        ],
        "chores_to_check": [_stored(t, chores[t.chore_id]) for t in waiting],
        "rewards_to_ok": [
            {
                "redemption_id": r.id,
                "kid_id": r.member_id,
                "reward_id": r.reward_id,
                "name": rewards[r.reward_id].name,
                "cost": r.cost,
                "left": balances[r.member_id],
                "asked_on": r.asked_on.isoformat(),
            }
            for r in asked
        ],
        "slipped": [
            {
                "name": chores[t.chore_id].name,
                "kid_id": t.kid_id,
                "due": t.due.isoformat() if t.due else None,
            }
            for t in turns
            if t.state == MISSED and t.closes and t.closes >= today - DAY
        ],
    }


def upcoming(store: Store, after: date, last: date) -> list[dict[str, Any]]:
    """Return dated chores due after one day, up to and including another."""
    out = []
    recent = store.recent_turns()
    for chore in store.chores().values():
        if chore.archived or not chore.kids or not chore.schedule.dated:
            continue
        stored = {(t.period, t.slot): t for t in recent.get(chore.id, [])}
        finished = {key for key, t in stored.items() if t.state != OPEN}
        for window in windows(chore.schedule, store.pauses(chore.id), after):
            if window.due > last:
                break
            if window.due <= after:
                continue
            left = [s for s in rules.slots(chore) if (window.period, s) not in finished]
            if not left:
                continue
            kids = left if chore.who == "each" else _whose(chore.who, chore.kids, window.index)
            handed = stored.get((window.period, SHARED))
            if handed and handed.kid_id:
                kids = [handed.kid_id]
            out.append(
                {
                    "due": window.due.isoformat(),
                    "chore_id": chore.id,
                    "name": chore.name,
                    "icon": chore.icon,
                    "who": chore.who,
                    "kids": list(kids),
                    "every_day": chore.schedule.kind == "repeat"
                    and (chore.schedule.unit, chore.schedule.every) == ("day", 1),
                }
            )
    return sorted(out, key=lambda e: (str(e["due"]), str(e["name"])))


def preview(
    schedule: Schedule, who: str, kids: Sequence[int], today: date, count: int
) -> list[dict[str, Any]]:
    """Return the first dates from today, and whose they'd be."""
    if not kids:
        return []
    if not schedule.dated:
        due = max(schedule.start, today).isoformat() if schedule.kind == "after" else None
        return [{"due": due, "kids": list(_whose(who, kids, 0))}]
    found = (w for w in windows(schedule, Pauses(), today) if w.due >= today)
    return [
        {"due": w.due.isoformat(), "kids": list(_whose(who, kids, w.index))}
        for w in islice(found, count)
    ]


def _whose(who: str, kids: Sequence[int], index: int) -> Sequence[int]:
    return [kids[index % len(kids)]] if who == "turns" else kids


def for_actor(board: dict[str, Any], actor: Actor) -> dict[str, Any]:
    """Return the board as this person may see it."""
    return board if actor.parent else {k: v for k, v in board.items() if k not in PARENTS_ONLY}


def _finished(chore: Chore, turns: Sequence[Turn], today: date) -> bool:
    """Whether nothing more will ever come of a chore, such as a one-time one that's done."""
    never = Pauses()  # a paused chore isn't finished
    if any(t.state == WAITING for t in turns) or rules.open_turns(
        replace(chore, archived=False), turns, never, today
    ):
        return False
    schedule = chore.schedule
    if not schedule.dated:
        once = schedule.kind == "anytime" and schedule.gap is None and schedule.start <= today
        return once or (schedule.until is not None and schedule.until < today)
    done = {(t.period, t.slot) for t in turns if t.state != OPEN}
    return not any(
        (window.period, slot) not in done
        for window in windows(schedule, never, today)
        if window.due > today
        for slot in rules.slots(chore)
    )


def household(store: Store, today: date) -> dict[str, Any]:
    """Return every definition, for the setup screens."""
    balances, recent = store.balances(), store.recent_turns()
    chores = []
    for chore in store.chores().values():
        row = asdict(chore)
        row["schedule"] = chore.schedule.to_dict()
        row["since"] = chore.since.isoformat()
        row["finished"] = _finished(chore, recent.get(chore.id, []), today)
        row["paused"] = bool(
            store.one("SELECT 1 FROM pause WHERE chore_id = ? AND last_day IS NULL", (chore.id,))
        )
        chores.append(row)
    return {
        "members": [{**asdict(m), "points": balances[m.id]} for m in store.members().values()],
        "chores": chores,
        "rewards": [asdict(r) for r in store.rewards().values()],
        "holidays": [
            {"id": r["id"], "first": r["first_day"], "last": r["last_day"]}
            for r in store.rows("SELECT * FROM pause WHERE chore_id IS NULL ORDER BY first_day")
        ],
        "screens": store.setting("screens") or [],
        "reminder": store.setting("reminder"),
    }


def history(store: Store, kid: int, before: int | None, count: int) -> dict[str, Any]:
    """Return a kid's points coming and going, newest first, with the total after each.

    What was undone isn't listed: it and its undoing cancel out.
    """
    chores, rewards, members = store.chores(), store.rewards(), store.members()
    redeemed = {r.id: rewards[r.reward_id].name for r in store.redemptions()}
    done = {r[0]: chores[r[1]].name for r in store.rows("SELECT id, chore_id FROM turn")}
    total, out = 0, []
    for r in store.rows(
        """SELECT ledger.*, action.day, action.role, action.member_id AS actor
        FROM ledger JOIN action ON action.id = ledger.action_id
        WHERE ledger.member_id = ? AND ledger.kind != 'undo' AND action.undone_by IS NULL
        ORDER BY ledger.id""",
        (kid,),
    ):
        total += r["delta"]
        name = r["note"]
        if r["kind"] == "chore":
            name = done.get(r["turn_id"])
        elif r["kind"] in ("reward", "refund"):
            name = redeemed.get(r["redemption_id"])
        out.append(
            {
                "id": r["id"],
                "day": r["day"],
                "kind": r["kind"],
                "name": name,
                "delta": r["delta"],
                "total": total,
                "by": members[r["actor"]].name if r["actor"] else None,
            }
        )
    found = [e for e in reversed(out) if before is None or e["id"] < before]
    return {"entries": found[:count], "more": len(found) > count}


def describe(store: Store, action_id: int) -> dict[str, Any] | None:
    """Say who did what to which chores or rewards, in names rather than numbers."""
    found = store.rows("SELECT * FROM action WHERE id = ?", (action_id,))
    if not found:
        return None
    action = subject = found[0]
    if action["kind"] == "undo":  # describe what was undone
        undone = store.rows("SELECT * FROM action WHERE undone_by = ?", (action_id,))
        subject = undone[0] if undone else action
    members, chores, rewards = store.members(), store.chores(), store.rewards()
    items = []
    for change in json.loads(subject["changes"]):
        row = store.raw(change["table"], change["id"]) or change["before"]
        if row is None:  # created by the action, and gone now that it's undone
            continue
        if change["table"] == "turn":
            kids = row["kids"] or ([row["kid_id"]] if row["kid_id"] else [])
            name, points = chores[row["chore_id"]].name, row["points"]
        else:
            kids, points = [row["member_id"]], row["cost"]
            name = rewards[row["reward_id"]].name
        names = [members[k].name for k in kids]
        items.append(
            {
                "name": name,
                "kids": names,
                "kid_ids": kids,
                "points": points,
                "note": row.get("note"),
                "thanks": row.get("thanks"),
            }
        )
    for entry in store.rows(
        "SELECT * FROM ledger WHERE action_id = ? AND kind = 'adjust'", (subject["id"],)
    ):
        kid = members[entry["member_id"]]
        items.append(
            {
                "name": entry["note"],
                "kids": [kid.name],
                "kid_ids": [kid.id],
                "points": entry["delta"],
                "note": None,
                "thanks": None,
            }
        )
    by = members[action["member_id"]].name if action["member_id"] else None
    return {"kind": action["kind"], "by": by, "role": action["role"], "items": items}
