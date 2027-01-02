"""The one link between Home Assistant and the core.

Everything goes through here: it runs the core off the event loop, and after every
change it refreshes the entities and open screens together.
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Callable
from dataclasses import dataclass
from functools import partial
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator

from .const import DOMAIN
from .core import SYSTEM, Actor, ByName, Member, Service, Store

if TYPE_CHECKING:
    from .phones import Phones

_LOGGER = logging.getLogger(__name__)

type ChoreControlEntry = ConfigEntry[Hub]


@dataclass(frozen=True)
class Snapshot:
    """What the entities and screens show, all from the same moment."""

    board: dict[str, Any]
    logins: dict[str, Actor]
    people: tuple[Member, ...]
    reminder: str | None

    @property
    def kids(self) -> dict[int, dict[str, Any]]:
        """Return the kids by number."""
        return {kid["id"]: kid for kid in self.board["kids"]}


class Hub(DataUpdateCoordinator[Snapshot]):
    """Runs the core for Home Assistant."""

    config_entry: ChoreControlEntry

    def __init__(self, hass: HomeAssistant, entry: ChoreControlEntry, service: Service) -> None:
        """Wrap an open core."""
        super().__init__(hass, _LOGGER, config_entry=entry, name=DOMAIN)
        self.service = service
        self.names = ByName(service)
        self.stopped = False
        self.phones: Phones | None = None
        self._one_at_a_time = asyncio.Lock()
        self._watchers: list[Callable[[dict[str, Any]], None]] = []

    @property
    def store(self) -> Store:
        """Return the database."""
        return self.service.store

    def _snapshot(self) -> Snapshot:
        return Snapshot(self.service.board(SYSTEM), self.service.logins(), *self.service.reach())

    async def _async_update_data(self) -> Snapshot:
        async with self._one_at_a_time:  # so an older view can't replace a newer one
            return await self.hass.async_add_executor_job(self._snapshot)

    async def async_read(self, method: Callable[..., Any], *args: Any, **values: Any) -> Any:
        """Ask the core something."""
        return await self.hass.async_add_executor_job(partial(method, *args, **values))

    async def async_act(
        self, login: str | None, method: Callable[..., Any], *args: Any, **values: Any
    ) -> Any:
        """Do something as a signed-in user, then update everything.

        No login means Home Assistant itself: an automation an administrator made.
        """

        def act() -> tuple[Any, dict[str, Any] | None]:
            actor = self.service.actor_for(login) if login else SYSTEM
            result = method(actor, *args, **values)
            number = result.get("action") if isinstance(result, dict) else None
            return result, self.service.describe(number) if number else None

        result, happened = await self.hass.async_add_executor_job(act)
        await self.async_refresh()
        if happened:
            for watcher in list(self._watchers):
                watcher(happened)
        return result

    @callback
    def async_stop(self) -> None:
        """Tell open screens to look for a new hub, because this one is closing."""
        self.stopped = True
        self.async_update_listeners()

    @callback
    def async_watch(self, watcher: Callable[[dict[str, Any]], None]) -> CALLBACK_TYPE:
        """Call this whenever somebody does something."""
        self._watchers.append(watcher)
        return partial(self._watchers.remove, watcher)
