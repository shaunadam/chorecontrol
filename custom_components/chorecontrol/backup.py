"""Keep the database safe to copy while Home Assistant makes a backup."""

from __future__ import annotations

from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .hub import ChoreControlEntry


def _entries(hass: HomeAssistant) -> list[ChoreControlEntry]:
    return hass.config_entries.async_loaded_entries(DOMAIN)


async def async_pre_backup(hass: HomeAssistant) -> None:
    """Settle the main file. Chores can still be done while the backup runs."""
    for entry in _entries(hass):
        await hass.async_add_executor_job(entry.runtime_data.store.freeze)


async def async_post_backup(hass: HomeAssistant) -> None:
    """Go back to normal."""
    for entry in _entries(hass):
        await hass.async_add_executor_job(entry.runtime_data.store.thaw)
