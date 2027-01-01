"""Home Assistant actions, for automations, scripts, voice and Developer Tools.

They take names, not numbers. An action run by a signed-in person is limited to what
that person may do; one run by an automation counts as Home Assistant itself.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

import voluptuous as vol
from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv

from .const import DOMAIN
from .core import Actor, CoreError
from .hub import Hub

WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
POINTS = vol.All(vol.Coerce(int), vol.Range(min=0))
NAMES = vol.All(cv.ensure_list, [cv.string])

DONE = vol.Schema({vol.Required("chore"): cv.string, vol.Optional("kids"): NAMES})
SKIP = vol.Schema({vol.Required("chore"): cv.string, vol.Optional("kid"): cv.string})
APPROVE = vol.Schema(
    {
        vol.Optional("chore"): cv.string,
        vol.Optional("kid"): cv.string,
        vol.Optional("thanks"): cv.string,
    }
)
REDO = vol.Schema(
    {
        vol.Required("chore"): cv.string,
        vol.Optional("kid"): cv.string,
        vol.Optional("note"): cv.string,
    }
)
REDEEM = vol.Schema({vol.Required("reward"): cv.string, vol.Optional("kid"): cv.string})
APPROVE_REWARD = vol.Schema({vol.Optional("reward"): cv.string, vol.Optional("kid"): cv.string})
ADJUST = vol.Schema(
    {
        vol.Required("kid"): cv.string,
        vol.Required("points"): vol.Coerce(int),
        vol.Required("reason"): cv.string,
    }
)
UNDO = vol.Schema({vol.Optional("action_id"): vol.Coerce(int)})
DAYS = vol.All(vol.Coerce(int), vol.Range(min=0, max=3650))
CREATE_CHORE = vol.Schema(
    {
        vol.Required("name"): cv.string,
        vol.Required("points"): POINTS,
        vol.Optional("who", default="each"): vol.In(["each", "anyone", "turns", "together"]),
        vol.Optional("kids"): NAMES,
        vol.Optional("when", default="repeat"): vol.In(["once", "repeat", "after", "anytime"]),
        vol.Optional("start"): cv.date,
        vol.Optional("until"): cv.date,
        vol.Optional("every", default=1): vol.Coerce(int),
        vol.Optional("unit"): vol.In(["day", "week", "month"]),
        vol.Optional("weekdays"): vol.All(cv.ensure_list, [vol.In(WEEKDAYS)]),
        vol.Optional("month_day"): vol.Coerce(int),
        vol.Optional("gap"): DAYS,
        vol.Optional("early", default=0): DAYS,
        vol.Optional("late", default=0): DAYS,
        vol.Optional("needs_approval", default=True): cv.boolean,
        vol.Optional("bonus", default=False): cv.boolean,
    }
)
CREATE_REWARD = vol.Schema(
    {
        vol.Required("name"): cv.string,
        vol.Required("cost"): POINTS,
        vol.Optional("cooldown_days", default=0): DAYS,
        vol.Optional("needs_approval", default=True): cv.boolean,
    }
)


def _create_chore(hub: Hub) -> Callable[..., dict[str, Any]]:
    def create(actor: Actor, **data: Any) -> dict[str, Any]:
        names = data.pop("kids", None)
        kids = [hub.names.kid(n) for n in names] if names else list(hub.data.kids)
        start = data.pop("start", None) or hub.service.today
        until = data.pop("until", None)
        # Naming a weekday or a day of the month already says which unit.
        unit = "week" if data.get("weekdays") else "month" if data.get("month_day") else "day"
        schedule = {
            "unit": data.pop("unit", unit),
            "kind": data.pop("when"),
            "start": start.isoformat(),
            "until": until.isoformat() if until else None,
            "weekdays": [WEEKDAYS.index(d) for d in data.pop("weekdays", [])],
            "month_day": data.pop("month_day", None),
            "gap": data.pop("gap", None),
            **{k: data.pop(k) for k in ("every", "early", "late")},
        }
        return {"chore_id": hub.service.save_chore(actor, kids=kids, schedule=schedule, **data)}

    return create


def _create_reward(hub: Hub) -> Callable[..., dict[str, Any]]:
    return lambda actor, **data: {"reward_id": hub.service.save_reward(actor, **data)}


ACTIONS: dict[str, tuple[vol.Schema, Callable[[Hub], Callable[..., Any]]]] = {
    "done": (DONE, lambda hub: hub.names.done),
    "skip": (SKIP, lambda hub: hub.names.skip),
    "approve": (APPROVE, lambda hub: hub.names.approve),
    "redo": (REDO, lambda hub: hub.names.redo),
    "redeem": (REDEEM, lambda hub: hub.names.ask),
    "approve_reward": (APPROVE_REWARD, lambda hub: hub.names.approve_reward),
    "decline_reward": (REDEEM, lambda hub: hub.names.decline_reward),
    "adjust_points": (ADJUST, lambda hub: hub.names.adjust),
    "undo": (UNDO, lambda hub: hub.service.undo),
    "create_chore": (CREATE_CHORE, _create_chore),
    "create_reward": (CREATE_REWARD, _create_reward),
}


@callback
def async_setup(hass: HomeAssistant) -> None:
    """Register the actions."""

    async def handle(call: ServiceCall) -> ServiceResponse:
        entries = hass.config_entries.async_loaded_entries(DOMAIN)
        if not entries:
            raise ServiceValidationError("ChoreControl isn't running.")
        hub: Hub = entries[0].runtime_data
        method = ACTIONS[call.service][1](hub)
        try:
            result = await hub.async_act(call.context.user_id, method, **call.data)
        except CoreError as err:
            raise ServiceValidationError(str(err)) from err
        return dict(result) if call.return_response else None

    for name, (schema, _) in ACTIONS.items():
        hass.services.async_register(
            DOMAIN, name, handle, schema=schema, supports_response=SupportsResponse.OPTIONAL
        )
