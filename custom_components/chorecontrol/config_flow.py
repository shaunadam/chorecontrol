"""Setting up, and changing who's in the family."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TextSelectorConfig,
)

from .const import CONF_KIDS, CONF_LOGIN, CONF_PARENT, CONF_SCREENS, DATABASE, DOMAIN
from .core import CoreError
from .hub import Hub


async def _login_selector(hass: HomeAssistant, multiple: bool = False) -> SelectSelector:
    users = await hass.auth.async_get_users()
    options = [
        SelectOptionDict(value=u.id, label=u.name or u.id)
        for u in users
        if u.is_active and not u.system_generated
    ]
    return SelectSelector(
        SelectSelectorConfig(options=options, multiple=multiple, mode=SelectSelectorMode.DROPDOWN)
    )


class ChoreControlConfigFlow(ConfigFlow, domain=DOMAIN):
    """First-time setup: one parent, the kids, and any shared screens."""

    VERSION = 2

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> FamilyFlow:  # noqa: ARG004
        """Return the flow for later changes."""
        return FamilyFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask who's in the family, or offer to carry on with an earlier one."""
        found = Path(self.hass.config.path(DATABASE))
        if await self.hass.async_add_executor_job(found.exists):
            return await self.async_step_existing()
        errors = {}
        if user_input is not None:
            data = {**user_input, CONF_PARENT: user_input[CONF_PARENT].strip()}
            data[CONF_KIDS] = [k.strip() for k in data.get(CONF_KIDS, []) if k.strip()]
            if not data[CONF_PARENT]:
                errors[CONF_PARENT] = "name_needed"
            if not data[CONF_KIDS]:
                errors[CONF_KIDS] = "kid_needed"
            if data[CONF_LOGIN] in data.get(CONF_SCREENS, []):
                errors[CONF_SCREENS] = "parent_screen"
            if not errors:
                return self.async_create_entry(title="ChoreControl", data=data)
        schema = vol.Schema(
            {
                vol.Required(CONF_PARENT): TextSelector(),
                vol.Required(CONF_LOGIN): await _login_selector(self.hass),
                vol.Required(CONF_KIDS): TextSelector(TextSelectorConfig(multiple=True)),
                vol.Optional(CONF_SCREENS): await _login_selector(self.hass, multiple=True),
            }
        )
        suggested = user_input or {CONF_LOGIN: self.context.get("user_id")}
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(schema, suggested),
            errors=errors,
        )

    async def async_step_existing(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Carry on with the family that's already in the database."""
        if user_input is None:
            return self.async_show_form(step_id="existing")
        return self.async_create_entry(title="ChoreControl", data={})


class FamilyFlow(OptionsFlow):
    """Add, change or remove people, and choose the shared screens.

    Only Home Assistant administrators can open this, so it acts with full rights.
    """

    _member: dict[str, Any]

    @property
    def _hub(self) -> Hub:
        hub: Hub = self.config_entry.runtime_data
        return hub

    async def _save(self, method: str, *args: Any, **values: Any) -> str | None:
        """Do it, or return why it couldn't be done."""
        try:
            await self._hub.async_act(None, getattr(self._hub.service, method), *args, **values)
        except CoreError as err:
            return str(err)
        return None

    def _again(self, step: str, schema: vol.Schema, values: Any, problem: str) -> ConfigFlowResult:
        return self.async_show_form(
            step_id=step,
            data_schema=self.add_suggested_values_to_schema(schema, values or {}),
            errors={"base": "refused"} if problem else {},
            description_placeholders={"problem": problem},
        )

    async def async_step_init(
        self,
        user_input: dict[str, Any] | None = None,  # noqa: ARG002
    ) -> ConfigFlowResult:
        """Choose what to change."""
        if self.config_entry.state.recoverable is False or not hasattr(
            self.config_entry, "runtime_data"
        ):
            return self.async_abort(reason="not_running")
        return self.async_show_menu(
            step_id="init", menu_options=["add_kid", "add_parent", "person", "screens"]
        )

    async def async_step_add_kid(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Add a kid."""
        points = NumberSelector(
            NumberSelectorConfig(min=0, max=100000, step=1, mode=NumberSelectorMode.BOX)
        )
        schema = vol.Schema(
            {
                vol.Required("name"): TextSelector(),
                vol.Optional("ha_user_id"): await _login_selector(self.hass),
                vol.Optional("points", default=0): points,
            }
        )
        return await self._add("add_kid", "kid", schema, user_input)

    async def async_step_add_parent(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Add a parent."""
        schema = vol.Schema(
            {
                vol.Required("name"): TextSelector(),
                vol.Required("ha_user_id"): await _login_selector(self.hass),
            }
        )
        return await self._add("add_parent", "parent", schema, user_input)

    async def _add(
        self, step: str, role: str, schema: vol.Schema, user_input: dict[str, Any] | None
    ) -> ConfigFlowResult:
        problem = ""
        if user_input is not None:
            values = {**user_input, "role": role}
            if "points" in values:
                values["points"] = int(values["points"])
            problem = await self._save("save_member", **values) or ""
            if not problem:
                return self.async_create_entry(data={})
        return self._again(step, schema, user_input, problem)

    async def async_step_person(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Choose who to change."""
        members = await self._hub.async_read(self._hub.store.members)
        people = {str(m.id): m for m in members.values() if not m.archived}
        if user_input is not None:
            chosen = people[user_input["person"]]
            self._member = {
                "id": chosen.id,
                "name": chosen.name,
                "ha_user_id": chosen.ha_user_id,
            }
            return await self.async_step_edit()
        options = [SelectOptionDict(value=i, label=m.name) for i, m in people.items()]
        selector = SelectSelector(SelectSelectorConfig(options=options))
        return self.async_show_form(
            step_id="person", data_schema=vol.Schema({vol.Required("person"): selector})
        )

    async def async_step_edit(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Rename someone, link their login, or remove them."""
        schema = vol.Schema(
            {
                vol.Required("name"): TextSelector(),
                vol.Optional("ha_user_id"): await _login_selector(self.hass),
                vol.Optional("remove", default=False): bool,
            }
        )
        problem = ""
        if user_input is not None:
            member = self._member["id"]
            if user_input.get("remove"):
                problem = await self._save("archive_member", member) or ""
            else:
                login = user_input.get("ha_user_id")
                name = user_input["name"]
                saved = self._save("save_member", member, name=name, ha_user_id=login)
                problem = await saved or ""
            if not problem:
                return self.async_create_entry(data={})
        return self._again("edit", schema, user_input or self._member, problem)

    async def async_step_screens(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Choose which logins are shared screens."""
        schema = vol.Schema(
            {vol.Optional(CONF_SCREENS): await _login_selector(self.hass, multiple=True)}
        )
        problem = ""
        if user_input is not None:
            problem = await self._save("set_screens", user_input.get(CONF_SCREENS, [])) or ""
            if not problem:
                return self.async_create_entry(data={})
        else:
            user_input = {
                CONF_SCREENS: [k for k, a in self._hub.data.logins.items() if a.role == "screen"]
            }
        return self._again("screens", schema, user_input, problem)
