"""Notifications on the family's phones, through the Home Assistant app.

A phone belongs to whoever signed in on it, so there's nothing to set up. That sign-in
also decides what its buttons may do, never what a notification says.
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_point_in_utc_time, async_track_time_change
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .core import CoreError, Member, notices
from .core.notices import Notice
from .hub import ChoreControlEntry, Hub

_LOGGER = logging.getLogger(__name__)

APP = "mobile_app"
PRESSED = f"{APP}_notification_action"
# Long enough to finish a few chores, or to undo one, before a parent's phone buzzes.
SETTLE = timedelta(seconds=20)
OFF = "off"


@dataclass(frozen=True)
class Phone:
    """A phone or tablet with the Home Assistant app."""

    id: str
    name: str
    login: str
    webhook: str


@callback
def find_phones(hass: HomeAssistant) -> list[Phone]:
    """Return every phone that can get notifications."""
    if APP not in hass.config.components:
        return []
    from homeassistant.components.mobile_app.util import supports_push  # noqa: PLC0415

    return [
        Phone(data["device_id"], entry.title, data["user_id"], data["webhook_id"])
        for entry in hass.config_entries.async_loaded_entries(APP)
        if supports_push(hass, (data := entry.data)["webhook_id"])
    ]


def memory(hass: HomeAssistant) -> Store[dict[str, dict[str, str]]]:
    """Return where it's kept which notices each phone is showing."""
    return Store(hass, 1, f"{DOMAIN}.phones")


class Phones:
    """Keeps every parent's phone showing what waits for them, and tells kids good news."""

    def __init__(self, hass: HomeAssistant, entry: ChoreControlEntry, hub: Hub) -> None:
        """Get ready. Nothing is sent before `async_start`."""
        self.hass, self.entry, self.hub = hass, entry, hub
        self._memory = memory(hass)
        self._shown: dict[str, dict[str, str]] = {}
        self._one_at_a_time = asyncio.Lock()
        self._settling: CALLBACK_TYPE | None = None
        self._reminding: CALLBACK_TYPE | None = None
        self._remind_at: str | None = None

    async def async_start(self) -> None:
        """Start once Home Assistant has, because the phones load on their own time."""
        self._shown = await self._memory.async_load() or {}

        @callback
        def started(_hass: HomeAssistant) -> None:
            self.entry.async_on_unload(self.hub.async_add_listener(self._changed))
            self.entry.async_on_unload(self.hub.async_watch(self._happened))
            self.entry.async_on_unload(self.hass.bus.async_listen(PRESSED, self._pressed))
            self._changed()

        self.entry.async_on_unload(async_at_started(self.hass, started))
        self.entry.async_on_unload(self._stop)

    @callback
    def _stop(self) -> None:
        for timer in (self._settling, self._reminding):
            if timer:
                timer()
        self._settling = self._reminding = None

    # Who gets what

    def _of(self, person: Member) -> list[Phone]:
        """Return the phones someone wants notifications on."""
        if person.notify == OFF or not person.ha_user_id:
            return []
        mine = [p for p in find_phones(self.hass) if p.login == person.ha_user_id]
        # A chosen phone that has since been replaced mustn't mean silence.
        return [p for p in mine if p.id == person.notify] or mine

    def _everyones(self, role: str) -> Iterator[tuple[Member, Phone]]:
        for person in self.hub.data.people:
            if person.role == role:
                for phone in self._of(person):
                    yield person, phone

    # Sending

    async def _send(self, phone: Phone, message: str, title: str | None = None, **data: Any) -> str:
        """Send it, and return why it couldn't be sent, if it couldn't."""
        from homeassistant.components.mobile_app.const import DATA_NOTIFY  # noqa: PLC0415

        try:
            # Called directly because the named action only reaches one of two phones
            # that have the same name.
            await self.hass.data[APP][DATA_NOTIFY].async_send_message(
                message, title=title, target=[phone.webhook], data=data
            )
        except (HomeAssistantError, KeyError) as err:
            _LOGGER.info("Couldn't notify %s: %s", phone.name, err)
            return str(err) or "The phone can't be reached."
        return ""

    async def _tell(self, phone: Phone, tag: str, notice: Notice, quietly: bool = False) -> str:
        buttons = []
        for button in notice.buttons:
            ids = ",".join(map(str, button.ids))
            action = {"action": f"{DOMAIN}|{button.does}|{tag}|{ids}", "title": button.title}
            if button.asks:
                action |= {
                    "behavior": "textInput",
                    "textInputButtonTitle": "Send",
                    "textInputPlaceholder": button.asks,
                }
            buttons.append(action)
        page = f"/{DOMAIN}"
        return await self._send(
            phone,
            notice.message,
            notice.title,
            tag=f"{DOMAIN}-{tag}",
            group=DOMAIN,
            channel="Chores",
            url=page,  # iPhone
            clickAction=page,  # Android
            alert_once=True,
            actions=buttons,
            **({"push": {"interruption-level": "passive"}} if quietly else {}),
        )

    # What waits for parents

    @callback
    def _changed(self) -> None:
        if self.hub.stopped or not self.hub.last_update_success:
            return
        self._set_reminder()
        self._start(self._sync(only_clear=True))
        if not self._settling:
            self._settling = async_track_point_in_utc_time(
                self.hass, self._settled, dt_util.utcnow() + SETTLE
            )

    @callback
    def _settled(self, _now: datetime) -> None:
        self._settling = None
        self._start(self._sync())

    def _start(self, work: Any) -> None:
        self.entry.async_create_task(self.hass, work)

    async def _sync(self, only_clear: bool = False) -> None:
        """Make each phone show exactly what still waits."""
        async with self._one_at_a_time:
            before = {phone: dict(tags) for phone, tags in self._shown.items()}
            wanted = notices.to_answer(self.hub.data.board)
            parents = {phone.id for _, phone in self._everyones("parent")}
            phones = find_phones(self.hass)
            for phone in phones:
                mine = wanted if phone.id in parents else {}
                shown = self._shown.setdefault(phone.id, {})
                for tag in [t for t in shown if t not in mine]:
                    del shown[tag]
                    await self._send(phone, "clear_notification", tag=f"{DOMAIN}-{tag}")
                if only_clear:
                    continue
                for tag, notice in mine.items():
                    ids = ",".join(str(i) for b in notice.buttons for i in b.ids)
                    print_ = f"{notice.title}\n{notice.message}\n{ids}"
                    if shown.get(tag) == print_:
                        continue
                    if not await self._tell(phone, tag, notice, quietly=tag in shown):
                        shown[tag] = print_
            self._shown = {p.id: s for p in phones if (s := self._shown.get(p.id))}
            if self._shown != before:
                await self._memory.async_save(self._shown)

    async def _pressed(self, event: Event) -> None:
        """Do what a button says, as the person whose phone it is."""
        parts = str(event.data.get("action", "")).split("|")
        login = event.context.user_id
        if parts[0] != DOMAIN or len(parts) != 4 or not login:
            return
        _, does, tag, numbers = parts
        ids = [int(n) for n in numbers.split(",") if n.isdecimal()]
        board, service = self.hub.data.board, self.hub.service
        # Someone else may have answered some of them since it was sent.
        waiting = {t["turn_id"] for t in board["chores_to_check"]}
        asked = {r["redemption_id"] for r in board["rewards_to_ok"]}
        ids = [i for i in ids if i in (asked if does.endswith("_reward") else waiting)]
        note = str(event.data.get("reply_text") or "")[:200]
        problem = ""
        try:
            if not ids:
                problem = "That has already been answered."
            elif does == "approve":
                await self.hub.async_act(login, service.approve, ids)
            elif does == "thank":
                await self.hub.async_act(login, service.approve, ids, notices.THANKS)
            elif does == "redo":
                await self.hub.async_act(login, service.redo, ids[0], note)
            elif does == "approve_reward":
                await self.hub.async_act(login, service.approve_rewards, ids)
            elif does == "decline_reward":
                await self.hub.async_act(login, service.decline_reward, ids[0])
        except CoreError as err:
            problem = str(err)
        if problem:
            # Pressing took it off that phone, so show it again if it still waits.
            for phone in find_phones(self.hass):
                if phone.login == login:
                    self._shown.get(phone.id, {}).pop(tag, None)
                    await self._tell(phone, "problem", Notice("Nothing was changed", problem))
            self._changed()

    # News and reminders

    @callback
    def _happened(self, happened: dict[str, Any]) -> None:
        news = notices.news(happened, self.hub.data.board)
        for person, phone in self._everyones("kid"):
            if notice := news.get(person.id):
                # A name of its own, so that good news doesn't push out other good news.
                tag = f"news-{dt_util.utcnow().timestamp()}"
                self._start(self._tell(phone, tag, notice))

    @callback
    def _set_reminder(self) -> None:
        at = self.hub.data.reminder
        if at == self._remind_at:
            return
        self._remind_at = at
        if self._reminding:
            self._reminding()
            self._reminding = None
        if at:
            hour, minute = map(int, at.split(":"))
            self._reminding = async_track_time_change(
                self.hass, self._remind, hour=hour, minute=minute, second=0
            )

    async def _remind(self, _now: datetime) -> None:
        board = self.hub.data.board
        for person, phone in list(self._everyones("kid")):
            if notice := notices.reminder_for_kid(self.hub.data.kids[person.id]):
                await self._tell(phone, "reminder", notice)
        if notice := notices.reminder_for_parent(board):
            for _, phone in list(self._everyones("parent")):
                await self._tell(phone, "reminder", notice)

    async def async_test(self, member_id: int) -> dict[str, list[str]]:
        """Send someone a test, and return which phones it did and didn't go to."""
        out: dict[str, list[str]] = {"sent": [], "failed": []}
        for person in self.hub.data.people:
            for phone in self._of(person) if person.id == member_id else ():
                notice = Notice(
                    "It works!", f"{person.name} gets ChoreControl's notifications here."
                )
                problem = await self._tell(phone, "test", notice)
                out["failed" if problem else "sent"].append(phone.name)
        return out
