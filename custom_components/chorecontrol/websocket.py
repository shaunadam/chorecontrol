"""What ChoreControl's own screens talk to.

Each command is one core method. The signed-in user decides what's allowed, and
nothing in a message can say otherwise.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv

from .const import DOMAIN
from .core import Conflict, CoreError, NotAllowed
from .core.views import for_actor
from .hub import Hub
from .panel import screens_version
from .phones import find_phones

ID = vol.All(int, vol.Range(min=1))
IDS = [ID]
TURN = {
    vol.Required("chore_id"): ID,
    vol.Required("period"): str,
    vol.Required("slot"): vol.All(int, vol.Range(min=0)),
}
MEMBER = {
    vol.Optional("member_id"): ID,
    vol.Optional("name"): str,
    vol.Optional("role"): vol.In(["parent", "kid"]),
    vol.Optional("color"): vol.Maybe(str),
    vol.Optional("avatar"): vol.Maybe(str),
    vol.Optional("ha_user_id"): vol.Maybe(str),
    vol.Optional("notify"): vol.Maybe(str),
    vol.Optional("points"): int,
}
CHORE = {
    vol.Optional("chore_id"): ID,
    vol.Optional("name"): str,
    vol.Optional("description"): str,
    vol.Optional("icon"): vol.Maybe(str),
    vol.Optional("who"): str,
    vol.Optional("kids"): IDS,
    vol.Optional("schedule"): dict,
    vol.Optional("points"): int,
    vol.Optional("needs_approval"): bool,
    vol.Optional("auto_approve_days"): vol.Maybe(int),
    vol.Optional("bonus"): bool,
}
REWARD = {
    vol.Optional("reward_id"): ID,
    vol.Optional("name"): str,
    vol.Optional("description"): str,
    vol.Optional("icon"): vol.Maybe(str),
    vol.Optional("cost"): int,
    vol.Optional("cooldown_days"): int,
    vol.Optional("max_per_kid"): vol.Maybe(int),
    vol.Optional("max_total"): vol.Maybe(int),
    vol.Optional("needs_approval"): bool,
}
ARCHIVED = {vol.Optional("archived"): bool}

# Command name -> what it takes. Each has the same name as its method on `Service`.
ACTIONS: dict[str, dict[Any, Any]] = {
    "done": {**TURN, vol.Required("kids"): IDS},
    "undo": {vol.Optional("action_id"): ID},
    "undo_done": {vol.Required("turn_id"): ID},
    "approve": {
        vol.Required("turn_ids"): IDS,
        vol.Optional("thanks"): str,
        vol.Optional("kids"): IDS,
    },
    "thank": {vol.Required("turn_id"): ID, vol.Required("words"): str},
    "redo": {vol.Required("turn_id"): ID, vol.Optional("note"): str},
    "skip": TURN,
    "hand_over": {**TURN, vol.Required("kid"): ID},
    "ask": {vol.Required("reward_id"): ID, vol.Required("kid"): ID},
    "approve_rewards": {vol.Required("redemption_ids"): IDS},
    "decline_reward": {vol.Required("redemption_id"): ID},
    "set_goal": {vol.Required("kid"): ID, vol.Required("reward_id"): vol.Maybe(ID)},
    "adjust": {
        vol.Required("kid"): ID,
        vol.Required("delta"): int,
        vol.Required("reason"): str,
    },
    "set_reminder": {vol.Required("at"): vol.Maybe(str)},
    "save_member": MEMBER,
    "archive_member": {vol.Required("member_id"): ID},
    "set_screens": {vol.Required("ha_user_ids"): [str]},
    "save_chore": CHORE,
    "archive_chore": {vol.Required("chore_id"): ID, **ARCHIVED},
    "pause_chore": {vol.Required("chore_id"): ID},
    "resume_chore": {vol.Required("chore_id"): ID},
    "save_reward": REWARD,
    "archive_reward": {vol.Required("reward_id"): ID, **ARCHIVED},
    "add_holiday": {vol.Required("first"): cv.date, vol.Required("last"): cv.date},
    "end_holiday": {vol.Required("holiday_id"): ID},
    "load": {vol.Required("data"): dict},
}


@callback
def async_setup(hass: HomeAssistant) -> None:
    """Register the commands."""
    for name, schema in ACTIONS.items():
        websocket_api.async_register_command(hass, _action(name, schema))
    for command in (ws_subscribe, ws_test_phones, *READERS):
        websocket_api.async_register_command(hass, command)


def _hub(hass: HomeAssistant) -> Hub:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise CoreError("ChoreControl isn't running.")
    hub: Hub = entries[0].runtime_data
    return hub


def _action(name: str, schema: dict[Any, Any]) -> Callable[..., None]:
    @websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/{name}", **schema})
    @websocket_api.async_response
    async def handle(
        hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
    ) -> None:
        values = {k: v for k, v in msg.items() if k not in ("id", "type")}
        try:
            hub = _hub(hass)
            method = getattr(hub.service, name)
            result = await hub.async_act(connection.user.id, method, **values)
        except CoreError as err:
            connection.send_error(msg["id"], err.code, str(err))
        else:
            connection.send_result(msg["id"], result)

    return handle


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send the board now and after every change, as this login may see it."""
    try:
        hub = _hub(hass)
        if connection.user.id not in hub.data.logins:
            raise NotAllowed("This login isn't linked to anyone in ChoreControl.")
    except CoreError as err:
        connection.send_error(msg["id"], err.code, str(err))
        return

    @callback
    def send() -> None:
        actor = hub.data.logins.get(connection.user.id)
        connection.send_event(
            msg["id"],
            {
                "online": hub.last_update_success and not hub.stopped,
                "stopped": hub.stopped,
                "screens": screens_version(hass),
                "me": {"role": actor.role, "member_id": actor.member_id} if actor else None,
                "board": for_actor(hub.data.board, actor) if actor else None,
            },
        )

    connection.subscriptions[msg["id"]] = hub.async_add_listener(send)
    connection.send_result(msg["id"])
    send()


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/test_phones", vol.Required("member_id"): ID}
)
@websocket_api.async_response
async def ws_test_phones(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send someone a test notification."""
    try:
        hub = _hub(hass)
        actor = hub.data.logins.get(connection.user.id)
        if not actor or not actor.parent or not hub.phones:
            raise NotAllowed("Only parents can do that.")
        result = await hub.phones.async_test(msg["member_id"])
        if result["failed"] or not result["sent"]:
            failed = " and ".join(result["failed"]) or "a phone"
            raise Conflict(
                f"Couldn't reach {failed}. Open the Home Assistant app on it, and retry."
            )
        connection.send_result(msg["id"], None)
    except CoreError as err:
        connection.send_error(msg["id"], err.code, str(err))


def _reader(
    name: str, schema: dict[Any, Any], read: Callable[[Hub, Any, dict[str, Any]], Any]
) -> Callable[..., None]:
    """Build a command that only looks. Anyone linked may, unless `read` refuses."""

    @websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/{name}", **schema})
    @websocket_api.async_response
    async def handle(
        hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
    ) -> None:
        try:
            hub = _hub(hass)
            result = await hub.async_read(
                lambda: read(hub, hub.service.actor_for(connection.user.id), msg)
            )
            if name == "household":
                result["logins"] = await _logins(hass)
                result["phones"] = [
                    {"id": p.id, "name": p.name, "login": p.login} for p in find_phones(hass)
                ]
        except CoreError as err:
            connection.send_error(msg["id"], err.code, str(err))
        else:
            connection.send_result(msg["id"], result)

    return handle


async def _logins(hass: HomeAssistant) -> list[dict[str, Any]]:
    """Return the people who can sign in to Home Assistant, to link to the family."""
    users = await hass.auth.async_get_users()
    return [{"id": u.id, "name": u.name} for u in users if u.is_active and not u.system_generated]


ws_rewards = _reader("rewards", {}, lambda hub, _actor, _msg: hub.service.rewards())
ws_upcoming = _reader(
    "upcoming",
    {vol.Optional("days", default=7): vol.All(int, vol.Range(min=1, max=366))},
    lambda hub, _actor, msg: hub.service.upcoming(msg["days"]),
)
ws_preview = _reader(
    "preview",
    {vol.Required("schedule"): dict, vol.Required("who"): str, vol.Required("kids"): IDS},
    lambda hub, _actor, msg: hub.service.preview(msg["schedule"], msg["who"], msg["kids"]),
)
ws_household = _reader("household", {}, lambda hub, actor, _msg: hub.service.household(actor))
ws_export = _reader("export", {}, lambda hub, actor, _msg: hub.service.export(actor))
ws_history = _reader(
    "history",
    {vol.Required("kid"): ID, vol.Optional("before"): ID},
    lambda hub, actor, msg: hub.service.history(actor, msg["kid"], msg.get("before")),
)
READERS = (ws_rewards, ws_upcoming, ws_preview, ws_household, ws_export, ws_history)
