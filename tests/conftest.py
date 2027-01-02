"""A real Home Assistant: its own startup code, web server, logins and database file.

Only the clock is ours, so that a test can move to tomorrow. Nothing here depends on
Home Assistant's internal test kit, which lags behind its releases.
"""

from __future__ import annotations

import json
import logging
import socket
from contextlib import contextmanager
from datetime import UTC, datetime
from typing import Any
from zoneinfo import ZoneInfo

import aiohttp
import pytest
from aiohttp import web
from homeassistant import bootstrap, config_entries, loader
from homeassistant.auth.const import GROUP_ID_ADMIN, GROUP_ID_USER
from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import Context, HomeAssistant
from homeassistant.core_config import async_process_ha_core_config
from homeassistant.helpers import event
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from custom_components.chorecontrol.const import DOMAIN

ZONE = ZoneInfo("America/Edmonton")


class Clock:
    """The time Home Assistant believes it is."""

    def __init__(self, patch: pytest.MonkeyPatch) -> None:
        self.at: datetime | None = datetime(2027, 1, 4, 9, tzinfo=ZONE)
        patch.setattr(dt_util, "utcnow", self.utcnow)
        patch.setattr(dt_util, "now", self.now)
        patch.setattr(event, "time_tracker_utcnow", self.utcnow)
        patch.setattr(event, "time_tracker_timestamp", lambda: self.utcnow().timestamp())

    def utcnow(self) -> datetime:
        return self.at.astimezone(UTC) if self.at else datetime.now(UTC)

    def now(self, zone=None) -> datetime:
        return self.utcnow().astimezone(zone or dt_util.get_default_time_zone())

    @contextmanager
    def real(self):
        """Use the true time, for sign-in tokens, which are checked against it."""
        at, self.at = self.at, None
        yield
        self.at = at

    def move(self, hass: HomeAssistant, when: datetime) -> None:
        """Jump ahead, running whatever Home Assistant has set to happen by then."""
        self.at = when
        for timer in list(hass.loop._scheduled):
            due = getattr(timer._callback, "expected_fire_timestamp", None)
            if due is not None and due <= when.timestamp() and not timer.cancelled():
                fire = timer._callback
                timer.cancel()
                fire()


@pytest.fixture
def clock(monkeypatch):
    return Clock(monkeypatch)


@pytest.fixture
async def hass(clock, tmp_path):
    """A started Home Assistant with nothing set up but the essentials."""
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        port = probe.getsockname()[1]
    config = {
        "homeassistant": {"time_zone": str(ZONE), "name": "Home"},
        "http": {"server_host": ["127.0.0.1"], "server_port": port},
    }
    # Home Assistant's own welcome has been seen already.
    (tmp_path / ".storage").mkdir()
    steps = {"done": ["user", "core_config", "analytics", "integration"]}
    (tmp_path / ".storage/onboarding").write_text(
        json.dumps({"version": 4, "minor_version": 1, "key": "onboarding", "data": steps})
    )
    found = HomeAssistant(str(tmp_path))
    loader.async_setup(found)
    found.config_entries = config_entries.ConfigEntries(found, config)
    assert await bootstrap.async_load_base_functionality(found)
    await async_process_ha_core_config(found, config["homeassistant"])
    for part in ("homeassistant", "http", "auth", "websocket_api"):
        assert await async_setup_component(found, part, config), part
    await found.data["http"].async_promote_pending()  # the port is meant
    await found.async_start()
    found.data["test_url"] = f"ws://127.0.0.1:{port}/api/websocket"
    problems: list[str] = []
    handler = logging.Handler(logging.ERROR)
    handler.emit = lambda record: (
        None if "turbojpeg" in record.getMessage() else problems.append(record.getMessage())
    )
    logging.getLogger().addHandler(handler)
    found.data["test_problems"] = problems
    yield found
    logging.getLogger().removeHandler(handler)
    await found.async_stop(force=True)
    assert problems == [], "Home Assistant logged errors"


@pytest.fixture
async def users(hass):
    """A parent, a kid, the wall's shared login, and an admin who isn't in the family."""
    roles = {
        "alex": GROUP_ID_ADMIN,
        "emma": GROUP_ID_USER,
        "wall": GROUP_ID_USER,
        "bob": GROUP_ID_ADMIN,
    }
    return {n: await hass.auth.async_create_user(n, group_ids=[g]) for n, g in roles.items()}


class Socket:
    """A signed-in connection, as a browser makes."""

    def __init__(self, ws: aiohttp.ClientWebSocketResponse) -> None:
        self._ws, self._last = ws, 0

    async def send(self, command: str, **data: Any) -> None:
        self._last += 1
        kind = command if "/" in command else f"{DOMAIN}/{command}"
        await self._ws.send_json({"id": self._last, "type": kind, **data})

    async def read(self) -> dict[str, Any]:
        return await self._ws.receive_json(timeout=10)

    async def ask(self, command: str, **data: Any) -> dict[str, Any]:
        await self.send(command, **data)
        return await self.read()


class Home:
    """A family using ChoreControl."""

    def __init__(self, hass: HomeAssistant, clock: Clock, users: dict[str, Any]) -> None:
        self.hass, self.clock, self.users = hass, clock, users
        self.browser = aiohttp.ClientSession()

    async def start(self) -> None:
        flow = await self.hass.config_entries.flow.async_init(
            DOMAIN, context={"source": SOURCE_USER}
        )
        done = await self.hass.config_entries.flow.async_configure(
            flow["flow_id"],
            {
                "parent": "Alex",
                "login": self.users["alex"].id,
                "kids": ["Emma", "Jack"],
                "screens": [self.users["wall"].id],
            },
        )
        await self.hass.async_block_till_done()
        self.entry = done["result"]
        emma = self.kid("Emma")
        await self.hub.async_act(
            None, self.hub.service.save_member, emma, ha_user_id=self.users["emma"].id
        )

    async def close(self) -> None:
        await self.browser.close()

    @property
    def hub(self):
        return self.entry.runtime_data

    def kid(self, name: str) -> int:
        return next(k for k, v in self.hub.data.kids.items() if v["name"] == name)

    async def act(self, by: str | None, action: str, /, **data: Any) -> Any:
        """Run a Home Assistant action as someone, or as an automation."""
        context = Context(user_id=self.users[by].id if by else None)
        result = await self.hass.services.async_call(
            DOMAIN, action, data, blocking=True, context=context, return_response=True
        )
        await self.hass.async_block_till_done()
        return result

    def state(self, entity: str) -> str:
        found = self.hass.states.get(entity)
        assert found, f"{entity} isn't in {sorted(self.hass.states.async_entity_ids())}"
        return found.state

    def points(self, kid: str) -> int:
        return int(self.state(f"sensor.{kid}_points"))

    async def go_to(self, *when: int) -> None:
        self.clock.move(self.hass, datetime(*when, tzinfo=ZONE))
        await self.hass.async_block_till_done(wait_background_tasks=True)

    @property
    def url(self) -> str:
        found: str = self.hass.data["test_url"]
        return found.replace("ws:", "http:").removesuffix("/api/websocket")

    async def token(self, who: str) -> str:
        with self.clock.real():
            auth = self.hass.auth
            refresh = await auth.async_create_refresh_token(self.users[who], "http://test/")
            return auth.async_create_access_token(refresh)

    async def socket(self, who: str) -> Socket:
        token = await self.token(who)
        ws = await self.browser.ws_connect(self.hass.data["test_url"])
        assert (await ws.receive_json())["type"] == "auth_required"
        await ws.send_json({"type": "auth", "access_token": token})
        assert (await ws.receive_json())["type"] == "auth_ok"
        return Socket(ws)


class Phone:
    """A phone with the Home Assistant app, as far as Home Assistant can tell."""

    def __init__(self, home: Home, name: str, webhook: str) -> None:
        self.home, self.name, self._webhook = home, name, webhook
        self.got: list[dict[str, Any]] = []

    @property
    def showing(self) -> dict[str, dict[str, Any]]:
        """What's on the screen: a newer one with the same tag replaces an older one."""
        out: dict[str, dict[str, Any]] = {}
        for sent in self.got:
            tag = sent["data"]["tag"].removeprefix("chorecontrol-")
            out.pop(tag, None)
            if sent["message"] != "clear_notification":
                out[tag] = sent
        return out

    async def press(self, title: str, tag: str, words: str | None = None) -> None:
        buttons = {b["title"]: b["action"] for b in self.showing[tag]["data"]["actions"]}
        await self.fire(buttons[title], words)

    async def fire(self, action: str, words: str | None = None) -> None:
        data = {"action": action} | ({"reply_text": words} if words is not None else {})
        event = {"event_type": "mobile_app_notification_action", "event_data": data}
        url = f"{self.home.url}/api/webhook/{self._webhook}"
        body = {"type": "fire_event", "data": event}
        async with self.home.browser.post(url, json=body) as answer:
            assert answer.status == 200
        await self.home.hass.async_block_till_done()


@pytest.fixture
async def add_phone(home):
    """Sign in to the app on a phone, as someone. Messages arrive at a small web server."""
    phones: dict[str, Phone] = {}

    async def push(request: web.Request) -> web.Response:
        sent = await request.json()
        phone = phones.get(sent["push_token"])
        if phone is None:
            return web.json_response({"errorMessage": "Gone"}, status=500)
        phone.got.append(sent)
        return web.json_response({}, status=201)

    app = web.Application()
    app.router.add_post("/push", push)
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "127.0.0.1", 0)
    await site.start()
    port = runner.addresses[0][1]
    assert await async_setup_component(home.hass, "mobile_app", {})

    async def add(who: str, name: str = "Phone", works: bool = True) -> Phone:
        key = f"{who}-{name}-{len(phones)}"
        details = {
            "app_id": "io.robbie.HomeAssistant",
            "app_name": "Home Assistant",
            "app_version": "2026.12",
            "device_id": key,
            "device_name": name,
            "manufacturer": "Google",
            "model": "Pixel",
            "os_name": "Android",
            "os_version": "16",
            "supports_encryption": False,
            "app_data": {"push_token": key, "push_url": f"http://127.0.0.1:{port}/push"},
        }
        head = {"Authorization": f"Bearer {await home.token(who)}"}
        url = f"{home.url}/api/mobile_app/registrations"
        async with home.browser.post(url, json=details, headers=head) as answer:
            assert answer.status == 201
            found = Phone(home, name, (await answer.json())["webhook_id"])
        if works:
            phones[key] = found
        await home.hass.async_block_till_done()
        return found

    yield add
    await runner.cleanup()


@pytest.fixture
async def home(hass, clock, users):
    """A running ChoreControl, on a Monday morning."""
    found = Home(hass, clock, users)
    await found.start()
    yield found
    await found.close()
