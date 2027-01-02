"""Numbers: points, what's due, and what's waiting for a parent."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.components.sensor import (
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .entity import ChoreEntity, add_for_each_kid
from .hub import ChoreControlEntry, Hub

PARALLEL_UPDATES = 0


@dataclass(frozen=True, kw_only=True)
class ChoreSensor(SensorEntityDescription):
    """A number, worked out from the board (or from one kid's part of it)."""

    value: Callable[[dict[str, Any]], int]
    more: Callable[[dict[str, Any]], dict[str, Any]] | None = None
    state_class: SensorStateClass | None = SensorStateClass.MEASUREMENT


def _named(items: list[dict[str, Any]]) -> dict[str, Any]:
    return {"chores": [item["name"] for item in items]}


def _when(kid: dict[str, Any], *timings: str) -> list[dict[str, Any]]:
    return [item for item in kid["todo"] if item["timing"] in timings]


def _waiting(kid: dict[str, Any]) -> list[dict[str, Any]]:
    return [turn for turn in kid["done"] if turn["state"] == "waiting"]


def _goal(kid: dict[str, Any]) -> dict[str, Any]:
    goal = kid["goal"]
    return {
        "on_the_way": kid["on_the_way"],
        "saving_for": goal["name"] if goal else None,
        "to_go": max(0, goal["cost"] - kid["points"]) if goal else None,
    }


KID = (
    ChoreSensor(key="points", value=lambda k: k["points"], more=_goal),
    ChoreSensor(
        key="due_today",
        value=lambda k: len(_when(k, "today", "redo")),
        more=lambda k: _named(_when(k, "today", "redo")),
    ),
    ChoreSensor(
        key="overdue",
        value=lambda k: len(_when(k, "late")),
        more=lambda k: _named(_when(k, "late")),
    ),
    ChoreSensor(
        key="waiting", value=lambda k: len(_waiting(k)), more=lambda k: _named(_waiting(k))
    ),
)
FAMILY = (
    ChoreSensor(key="chores_to_check", value=lambda b: len(b["chores_to_check"])),
    ChoreSensor(key="rewards_to_ok", value=lambda b: len(b["rewards_to_ok"])),
    ChoreSensor(
        key="up_for_grabs",
        value=lambda b: len(b["up_for_grabs"]),
        more=lambda b: _named(b["up_for_grabs"]),
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,  # noqa: ARG001
    entry: ChoreControlEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the sensors."""
    hub = entry.runtime_data
    async_add_entities(ChoreControlSensor(hub, d) for d in FAMILY)
    add_for_each_kid(
        entry, async_add_entities, lambda kid: [ChoreControlSensor(hub, d, kid) for d in KID]
    )


class ChoreControlSensor(ChoreEntity, SensorEntity):
    """One number."""

    entity_description: ChoreSensor

    def __init__(self, hub: Hub, description: ChoreSensor, kid: int | None = None) -> None:
        """Set up one number."""
        super().__init__(hub, description.key, kid)
        self.entity_description = description

    @property
    def native_value(self) -> int | None:
        """Return the number."""
        source = self.board if self.kid_id is None else self.kid
        return self.entity_description.value(source) if source else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return the names behind the number."""
        source = self.board if self.kid_id is None else self.kid
        more = self.entity_description.more
        return more(source) if more and source else None
