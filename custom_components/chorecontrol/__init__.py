"""ChoreControl 2.0: chores, points and rewards for a family, inside Home Assistant."""

from __future__ import annotations

import sqlite3
from datetime import datetime

from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

from . import actions, panel, websocket
from .const import CONF_KIDS, CONF_LOGIN, CONF_PARENT, CONF_SCREENS, DATABASE, DOMAIN, PLATFORMS
from .core import SYSTEM, CoreError, Service, Store
from .entity import device_key
from .hub import ChoreControlEntry, Hub
from .phones import Phones, memory

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:  # noqa: ARG001
    """Register what exists whether or not the integration is set up."""
    actions.async_setup(hass)
    websocket.async_setup(hass)
    await panel.async_setup(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ChoreControlEntry) -> bool:
    """Open the database and start."""
    try:
        store = await hass.async_add_executor_job(Store, hass.config.path(DATABASE))
    except (CoreError, sqlite3.Error) as err:
        raise ConfigEntryError(f"The ChoreControl database can't be opened: {err}") from err

    hub = Hub(hass, entry, Service(store, dt_util.now))
    try:
        if entry.data:
            await hass.async_add_executor_job(_first_people, hub.service, dict(entry.data))
            hass.config_entries.async_update_entry(entry, data={})
        await hub.async_config_entry_first_refresh()
    except BaseException:
        await hass.async_add_executor_job(store.close)
        raise
    entry.runtime_data = hub

    @callback
    def sync_devices() -> None:
        _sync_devices(hass, entry, hub)

    sync_devices()
    entry.async_on_unload(hub.async_add_listener(sync_devices))

    # Midnight is what matters. Checking every hour also copes with a changed time zone.
    async def on_the_hour(_now: datetime) -> None:
        await hub.async_refresh()

    entry.async_on_unload(async_track_time_change(hass, on_the_hour, minute=0, second=1))

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await panel.async_show(hass)
    hub.phones = Phones(hass, entry, hub)
    await hub.phones.async_start()
    return True


def _first_people(service: Service, data: dict) -> None:
    """Create the family entered during setup, unless there already is one."""
    with service.store.writing():
        if service.store.members():
            return
        service.save_member(
            SYSTEM, name=data[CONF_PARENT], role="parent", ha_user_id=data.get(CONF_LOGIN)
        )
        for name in data.get(CONF_KIDS, []):
            service.save_member(SYSTEM, name=name, role="kid")
        service.set_screens(SYSTEM, data.get(CONF_SCREENS, []))


@callback
def _sync_devices(hass: HomeAssistant, entry: ChoreControlEntry, hub: Hub) -> None:
    """Keep one device per kid: renamed with them, and gone when they are."""
    registry = dr.async_get(hass)
    wanted = {device_key(kid): data["name"] for kid, data in hub.data.kids.items()}
    wanted[device_key(None)] = "ChoreControl"
    for device in dr.async_entries_for_config_entry(registry, entry.entry_id):
        key = next((i[1] for i in device.identifiers if i[0] == DOMAIN), None)
        if key not in wanted:
            registry.async_remove_device(device.id)
        elif device.name != wanted[key]:
            registry.async_update_device(device.id, name=wanted[key])


async def async_unload_entry(hass: HomeAssistant, entry: ChoreControlEntry) -> bool:
    """Stop, and close the database."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    entry.runtime_data.async_stop()
    await hass.async_add_executor_job(entry.runtime_data.store.close)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ChoreControlEntry) -> None:  # noqa: ARG001
    """Take the page away. The database stays."""
    panel.async_remove(hass)
    await memory(hass).async_remove()
