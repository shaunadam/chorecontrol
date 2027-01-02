"""What just happened, for automations."""

from __future__ import annotations

from typing import Any

from homeassistant.components.event import EventEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .entity import ChoreEntity
from .hub import ChoreControlEntry

PARALLEL_UPDATES = 0

KINDS = {
    "done": "done",
    "approve": "approved",
    "redo": "sent_back",
    "skip": "skipped",
    "thank": "thanked",
    "hand_over": "handed_over",
    "ask": "reward_asked",
    "approve_reward": "reward_approved",
    "decline_reward": "reward_declined",
    "adjust": "points_adjusted",
    "undo": "undone",
}


async def async_setup_entry(
    hass: HomeAssistant,  # noqa: ARG001
    entry: ChoreControlEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the activity event."""
    async_add_entities([Activity(entry.runtime_data, "activity")])


class Activity(ChoreEntity, EventEntity):
    """Fires once for everything anyone does."""

    _attr_event_types = list(KINDS.values())

    async def async_added_to_hass(self) -> None:
        """Start watching."""
        await super().async_added_to_hass()
        self.async_on_remove(self.coordinator.async_watch(self._happened))

    @callback
    def _happened(self, what: dict[str, Any]) -> None:
        kind = KINDS.get(what["kind"])
        if kind is None:
            return
        items = what["items"]
        self._trigger_event(
            kind,
            {
                "names": [item["name"] for item in items],
                "kids": sorted({kid for item in items for kid in item["kids"]}),
                "points": sum(item["points"] for item in items),
                "by": what["by"],
                "from": what["role"],
            },
        )
        self.async_write_ha_state()

    @callback
    def _handle_coordinator_update(self) -> None:
        """Ignore refreshes: an event only changes when something happens."""
