"""The family's chores by date. Every-day chores are left out, or they'd bury the rest."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .entity import ChoreEntity
from .hub import ChoreControlEntry, Hub

PARALLEL_UPDATES = 0
LOOK_AHEAD = timedelta(days=31)


async def async_setup_entry(
    hass: HomeAssistant,  # noqa: ARG001
    entry: ChoreControlEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the calendar."""
    async_add_entities([ChoreCalendar(entry.runtime_data, "chores")], update_before_add=True)


class ChoreCalendar(ChoreEntity, CalendarEntity):
    """Chores still to do, from today on."""

    def __init__(self, hub: Hub, key: str) -> None:
        """Set up the calendar."""
        super().__init__(hub, key)
        self._next: CalendarEvent | None = None

    @property
    def event(self) -> CalendarEvent | None:
        """Return the next one."""
        return self._next

    async def async_update(self) -> None:
        """Find the next one."""
        today = dt_util.now().date()
        found = await self._events(today, today + LOOK_AHEAD)
        self._next = found[0] if found else None

    @callback
    def _handle_coordinator_update(self) -> None:
        self.async_schedule_update_ha_state(force_refresh=True)

    async def async_get_events(
        self,
        hass: HomeAssistant,  # noqa: ARG002
        start_date: datetime,
        end_date: datetime,
    ) -> list[CalendarEvent]:
        """Return what falls in the period being looked at."""
        first = dt_util.as_local(start_date).date()
        last = dt_util.as_local(end_date - timedelta(microseconds=1)).date()
        return await self._events(first, last)

    async def _events(self, first: date, last: date) -> list[CalendarEvent]:
        hub = self.coordinator
        found = await hub.async_read(hub.service.calendar, first, last)
        return [self._event(item) for item in found if not item["every_day"]]

    def _event(self, item: dict[str, Any]) -> CalendarEvent:
        kids = self.coordinator.data.kids
        names = [kids[k]["name"] for k in item["kids"] if k in kids]
        joined = (" or " if item["who"] == "anyone" else " and ").join(names)
        due = date.fromisoformat(item["due"])
        return CalendarEvent(
            start=due,
            end=due + timedelta(days=1),
            summary=f"{item['name']} ({joined})",
            uid=f"{item['chore_id']}:{item['due']}",
        )
