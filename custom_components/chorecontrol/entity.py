"""What all the entities share."""

from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import Any

from homeassistant.core import callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN, FAMILY
from .hub import ChoreControlEntry, Hub


def device_key(kid: int | None) -> str:
    """Return the permanent name of a kid's device, or the family's."""
    return FAMILY if kid is None else f"kid_{kid}"


class ChoreEntity(CoordinatorEntity[Hub]):
    """An entity for one kid, or for the family. Its id never depends on a name."""

    _attr_has_entity_name = True

    def __init__(self, hub: Hub, key: str, kid: int | None = None) -> None:
        """`key` names what it shows."""
        super().__init__(hub)
        self.kid_id = kid
        device = device_key(kid)
        self._attr_translation_key = key
        self._attr_unique_id = f"{device}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, device)},
            name="ChoreControl" if kid is None else hub.data.kids[kid]["name"],
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def board(self) -> dict[str, Any]:
        """Return everyone's day."""
        return self.coordinator.data.board

    @property
    def kid(self) -> dict[str, Any] | None:
        """Return this kid's day."""
        return self.coordinator.data.kids.get(self.kid_id) if self.kid_id else None

    @property
    def available(self) -> bool:
        """Return whether there's something to show. Trouble is never shown as zero."""
        return super().available and (self.kid_id is None or self.kid is not None)


@callback
def add_for_each_kid(
    entry: ChoreControlEntry,
    async_add: AddConfigEntryEntitiesCallback,
    build: Callable[[int], Iterable[Entity]],
) -> None:
    """Add entities for every kid, including ones who join later."""
    hub = entry.runtime_data
    known: set[int] = set()

    @callback
    def sync() -> None:
        kids = set(hub.data.kids)
        new = kids - known
        known.intersection_update(kids)
        known.update(new)
        if new:
            async_add([entity for kid in sorted(new) for entity in build(kid)])

    sync()
    entry.async_on_unload(hub.async_add_listener(sync))
