"""ChoreControl's own page in Home Assistant.

The page belongs to Home Assistant's run, not to the config entry, so a screen left
open on the wall keeps its place while the integration reloads.
"""

from __future__ import annotations

import hashlib
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, callback
from homeassistant.util.hass_dict import HassKey

from .const import DOMAIN

FOLDER = Path(__file__).parent / "frontend"
SCRIPT = "chorecontrol.js"
URL = f"/{DOMAIN}_static"
VERSION: HassKey[str] = HassKey(f"{DOMAIN}_screens")


def _fingerprint() -> str:
    return hashlib.sha256((FOLDER / SCRIPT).read_bytes()).hexdigest()[:12]


@callback
def screens_version(hass: HomeAssistant) -> str:
    """Return which screens are installed, so that open ones know when to reload."""
    return hass.data[VERSION]


async def async_setup(hass: HomeAssistant) -> None:
    """Serve the files, and show the page."""
    hass.data[VERSION] = await hass.async_add_executor_job(_fingerprint)
    await hass.http.async_register_static_paths([StaticPathConfig(URL, str(FOLDER), True)])
    await async_show(hass)


async def async_show(hass: HomeAssistant) -> None:
    """Add the page to the sidebar, unless it's there."""
    if DOMAIN in hass.data.get(frontend.DATA_PANELS, {}):
        return
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=DOMAIN,
        webcomponent_name="chorecontrol-panel",
        sidebar_title="Chores",
        sidebar_icon="mdi:star-check",
        module_url=f"{URL}/{SCRIPT}?v={screens_version(hass)}",
    )


@callback
def async_remove(hass: HomeAssistant) -> None:
    """Take the page out of the sidebar."""
    frontend.async_remove_panel(hass, DOMAIN)
