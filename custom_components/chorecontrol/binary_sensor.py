"""Whether a kid has finished for the day."""

from __future__ import annotations

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .entity import ChoreEntity, add_for_each_kid
from .hub import ChoreControlEntry

PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,  # noqa: ARG001
    entry: ChoreControlEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add one per kid."""
    hub = entry.runtime_data
    add_for_each_kid(entry, async_add_entities, lambda kid: [AllDone(hub, "all_done", kid)])


class AllDone(ChoreEntity, BinarySensorEntity):
    """On when nothing is left to do today."""

    @property
    def is_on(self) -> bool | None:
        """Return whether they've finished."""
        return not self.kid["todo"] if self.kid else None
