"""What phones are told, in words. Works from the board and decides nothing.

Parents get one notice per kid (or group of kids) with something to check, and one per
reward asked for. Each has a name, so that a newer one replaces it and an answer
anywhere takes it away everywhere.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from collections.abc import Sequence

THANKS = "Great job!"


@dataclass(frozen=True)
class Button:
    """Something to press. `does` and `ids` come back when it's pressed."""

    title: str
    does: str
    ids: tuple[int, ...]
    asks: str | None = None  # also lets the person type something


@dataclass(frozen=True)
class Notice:
    """One notification."""

    title: str
    message: str
    buttons: tuple[Button, ...] = ()


def _list(words: Sequence[str]) -> str:
    return " and ".join(filter(None, [", ".join(words[:-1]), *words[-1:]]))


def _points(number: int) -> str:
    return f"{number} point{'' if number == 1 else 's'}"


def to_answer(board: dict[str, Any]) -> dict[str, Notice]:
    """Return everything that waits for a parent, by the name of its notice."""
    names = {kid["id"]: kid["name"] for kid in board["kids"]}
    by_kids: dict[tuple[int, ...], list[dict[str, Any]]] = {}
    for turn in board["chores_to_check"]:
        by_kids.setdefault(tuple(sorted(turn["kids"])), []).append(turn)
    out = {}
    for kids, turns in by_kids.items():
        who = _list([names.get(kid, "Someone") for kid in kids])
        ids = tuple(turn["turn_id"] for turn in turns)
        points = sum(turn["points"] for turn in turns)
        each = " each" if len(kids) > 1 else ""
        redo: tuple[Button, ...] = ()
        if len(turns) == 1:
            title, message = f"{who}: {turns[0]['name']}", f"Done! {_points(points)}{each}."
            redo = (Button("Redo", "redo", ids, "What's left to do?"),)
        else:
            title = f"{who}: {len(turns)} chores to check"
            message = f"{_list([turn['name'] for turn in turns])}. {_points(points)}{each} in all."
        every = "Approve" if len(turns) == 1 else "Approve all"
        out["check-" + "-".join(map(str, kids))] = Notice(
            title,
            message,
            (Button(every, "approve", ids), Button(THANKS, "thank", ids), *redo),
        )
    for asked in board["rewards_to_ok"]:
        ids = (asked["redemption_id"],)
        out[f"reward-{ids[0]}"] = Notice(
            f"{names.get(asked['kid_id'], 'Someone')} would like: {asked['name']}",
            f"Spends {_points(asked['cost'])}, {asked['left']} left after.",
            (Button("Approve", "approve_reward", ids), Button("Not now", "decline_reward", ids)),
        )
    return out


def news(happened: dict[str, Any], board: dict[str, Any]) -> dict[int, Notice]:
    """Return what to tell each kid about something a parent did. Mostly good news."""
    if happened["role"] not in ("parent", "system"):
        return {}
    out = {}
    for kid in board["kids"]:
        items = [item for item in happened["items"] if kid["id"] in item["kid_ids"]]
        if items and (notice := _news(happened["kind"], items, kid)):
            out[kid["id"]] = notice
    return out


def _news(kind: str, items: list[dict[str, Any]], kid: dict[str, Any]) -> Notice | None:
    what = _list([item["name"] for item in items])
    points = sum(item["points"] for item in items)
    now = f"You have {_points(kid['points'])}."
    thanks = next((item["thanks"] for item in items if item["thanks"]), None)
    if kind == "approve" or (kind == "adjust" and points > 0):
        goal = kid["goal"]
        if goal and kid["points"] - points < goal["cost"] <= kid["points"]:
            now = f"You have {_points(kid['points'])}, enough for {goal['name']}!"
        return Notice(f"{thanks or 'Nice one!'} +{points}", f"{what}. {now}")
    if kind == "thank" and thanks:
        return Notice(thanks, f"For: {what}")
    if kind == "redo":
        note = items[0]["note"] or "Have another look."
        return Notice(f"Almost there: {what}", f"{note} It's still worth {_points(points)}.")
    if kind == "approve_reward":
        return Notice(f"You got it: {what}", "Enjoy!")
    if kind == "decline_reward":
        return Notice(f"Not now: {what}", f"Your {_points(points)} came back. {now}")
    return None


def reminder_for_kid(kid: dict[str, Any]) -> Notice | None:
    """Return what a kid still has to do today, if anything."""
    todo = kid["todo"]
    if not todo:
        return None
    points = sum(item["points"] for item in todo)
    return Notice(
        f"{len(todo)} to go today", f"{_list([i['name'] for i in todo])}. Worth {_points(points)}."
    )


def reminder_for_parent(board: dict[str, Any]) -> Notice | None:
    """Return how the day stands. Nothing on a day without chores."""

    def names(items: list[dict[str, Any]]) -> str:
        return _list([i["name"] + (" (overdue)" if i["timing"] == "late" else "") for i in items])

    lines = [f"{kid['name']}: {names(kid['todo'])}" for kid in board["kids"] if kid["todo"]]
    today = board["today"]
    grabs = [i for i in board["up_for_grabs"] if i["due"] and i["due"] <= today and not i["bonus"]]
    if grabs:
        lines.append(f"Anyone: {names(grabs)}")
    if lines:
        return Notice("Still to do today", "\n".join(lines))
    if any(kid["finished"] for kid in board["kids"]):
        return Notice("All done for today!", "Everyone has finished their chores.")
    return None
