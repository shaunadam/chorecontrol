"""A to-do list per kid, plus one for what's up for grabs. Ticking an item means done."""

from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.components.todo import (
    TodoItem,
    TodoItemStatus,
    TodoListEntity,
    TodoListEntityFeature,
)
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .core import CoreError
from .entity import ChoreEntity, add_for_each_kid
from .hub import ChoreControlEntry

PARALLEL_UPDATES = 0
DONE = "done"


async def async_setup_entry(
    hass: HomeAssistant,  # noqa: ARG001
    entry: ChoreControlEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the lists."""
    hub = entry.runtime_data
    async_add_entities([ChoreList(hub, "up_for_grabs")])
    add_for_each_kid(entry, async_add_entities, lambda kid: [ChoreList(hub, "chores", kid)])


def _uid(item: dict[str, Any]) -> str:
    return f"{item['chore_id']}/{item['period']}/{item['slot']}"


class ChoreList(ChoreEntity, TodoListEntity):
    """Chores that can be done today."""

    _attr_supported_features = TodoListEntityFeature.UPDATE_TODO_ITEM

    @property
    def todo_items(self) -> list[TodoItem] | None:
        """Return what's left to do, then what's done today."""
        if self.kid_id is None:
            return [self._left(i) for i in self.board["up_for_grabs"]]
        if self.kid is None:
            return None
        left = [*self.kid["todo"], *self.kid["early"], *self.kid["bonus"]]
        return [self._left(i) for i in left] + [
            TodoItem(
                uid=f"{DONE}/{turn['turn_id']}",
                summary=turn["name"],
                status=TodoItemStatus.COMPLETED,
            )
            for turn in self.kid["done"]
        ]

    @staticmethod
    def _left(item: dict[str, Any]) -> TodoItem:
        points = f"{item['points']} point{'' if item['points'] == 1 else 's'}"
        return TodoItem(
            uid=_uid(item),
            summary=item["name"],
            status=TodoItemStatus.NEEDS_ACTION,
            due=date.fromisoformat(item["due"]) if item["due"] else None,
            description=f"{points}. {item['note']}" if item["note"] else points,
        )

    async def async_update_todo_item(self, item: TodoItem) -> None:
        """Tick or untick. Who did it comes from the login, as everywhere else."""
        old = next((i for i in self.todo_items or [] if i.uid == item.uid), None)
        if old is None or old.uid is None:
            raise ServiceValidationError("That chore isn't on the list any more.")
        if item.status == old.status:
            raise ServiceValidationError("Change chores in ChoreControl, not in the list.")
        hub, login = self.coordinator, self._context.user_id if self._context else None
        try:
            if old.status == TodoItemStatus.COMPLETED:
                turn = int(old.uid.split("/")[1])
                await hub.async_act(login, hub.service.undo_done, turn)
                return
            chore, period, slot = old.uid.split("/")
            kids = await self._doers(login, old.uid)
            await hub.async_act(login, hub.service.done, int(chore), period, int(slot), kids)
        except CoreError as err:
            raise ServiceValidationError(str(err)) from err

    async def _doers(self, login: str | None, uid: str) -> list[int]:
        """Return who ticking this item says did it."""
        if self.kid is not None:
            # Something done together and sent back is redone by the same kids.
            kids = [k["id"] for k in self.board["kids"] if uid in map(_uid, k["todo"])]
            shared = uid.endswith("/0") and len(kids) > 1
            return kids if shared and self.kid_id in kids else [self.kid["id"]]
        actor = self.coordinator.data.logins.get(login or "")
        if actor is None or actor.role != "kid" or actor.member_id is None:
            raise ServiceValidationError(
                "This one is up for grabs, so use the Done action and say who did it."
            )
        return [actor.member_id]
