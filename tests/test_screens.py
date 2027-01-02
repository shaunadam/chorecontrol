"""The screens, in a real browser, signed in to a real Home Assistant.

Each size is one the family uses: the wall's monitor, a phone and a laptop.
Needs `pip install playwright` and Chromium (`playwright install chromium`).
"""

from __future__ import annotations

import json
import os
from datetime import timedelta
from pathlib import Path

import pytest
from homeassistant.setup import async_setup_component

from custom_components.chorecontrol import panel
from custom_components.chorecontrol.core import SYSTEM

playwright = pytest.importorskip("playwright.async_api")
expect = playwright.expect

SIZES = {"wall": (1920, 1080), "laptop": (1366, 768), "phone": (390, 844)}
HERE = "/opt/pw-browsers/chromium"  # where some machines already have it
SHOTS = os.environ.get("SCREENSHOTS")


@pytest.fixture
async def browser():
    async with playwright.async_playwright() as p:
        path = HERE if Path(HERE).is_file() else None
        found = await p.chromium.launch(executable_path=path)
        yield found
        await found.close()


@pytest.fixture
async def family(home):
    """Three kids with a believable Monday."""
    hub = home.hub
    await hub.async_act(None, hub.service.save_member, name="Cal", role="kid", points=12)
    today = hub.service.today

    async def chore(name, points=5, who="each", kids=(2, 3, 5), **values):
        when = {"kind": "repeat", "start": today.isoformat(), **values.pop("schedule", {})}
        await hub.async_act(
            None,
            hub.service.save_chore,
            name=name,
            who=who,
            kids=list(kids),
            points=points,
            schedule=when,
            **values,
        )

    home.family = {k["name"]: i for i, k in hub.data.kids.items()}
    kids = tuple(home.family.values())
    emma, jack, _ = kids
    await chore("Make bed", 2, kids=kids, needs_approval=False)
    await chore("Read for 20 minutes", 5, kids=(emma, jack))
    await chore("Empty the dishwasher", 5, "anyone", kids)
    soon = (today + timedelta(3)).isoformat()
    await chore(
        "Garage", 20, "together", kids, schedule={"kind": "once", "start": soon, "early": 7}
    )
    await chore("Laundry", 10, kids=(emma,), schedule={"kind": "once", "start": soon, "early": 7})
    await chore("Practise piano", 5, kids=(jack,), schedule={"kind": "anytime", "gap": 0})
    for name, cost in (("Ice cream", 20), ("Pick the movie", 50)):
        await hub.async_act(None, hub.service.save_reward, name=name, cost=cost)
    await hub.async_act(None, hub.service.adjust, emma, 30, "Start")
    return home


@pytest.fixture
def open_page(family, open_empty):
    """Open ChoreControl as someone, at one of the sizes, with the family's chores."""
    return open_empty


@pytest.fixture
def open_empty(home, browser):
    """Open ChoreControl as someone, at one of the sizes."""

    async def go(who: str, size: str, path: str = "", dark: bool = False, show: str = "nav"):
        with home.clock.real():
            auth = home.hass.auth
            refresh = await auth.async_create_refresh_token(home.users[who], "http://test/")
            token = auth.async_create_access_token(refresh)
        url = home.hass.data["test_url"].replace("ws:", "http:").removesuffix("/api/websocket")
        tokens = {
            "access_token": token,
            "refresh_token": refresh.token,
            "token_type": "Bearer",
            "expires_in": 1800,
            "expires": 4102444800000,
            "hassUrl": url,
            "clientId": "http://test/",
        }
        width, height = SIZES[size]
        context = await browser.new_context(
            viewport={"width": width, "height": height},
            color_scheme="dark" if dark else "light",
            has_touch=size == "phone",
        )
        await context.add_init_script(
            f"localStorage.setItem('hassTokens', {json.dumps(json.dumps(tokens))})"
        )
        page = await context.new_page()
        page.problems = []
        # Home Assistant's own pages ask for parts that this small one doesn't have.
        await page.expose_function("problem", page.problems.append)
        await page.add_init_script("""
          addEventListener('error', e => problem(String(e.message)));
          addEventListener('unhandledrejection', ({reason: r}) =>
            r?.code === 'unknown_command' || problem(r?.stack ?? JSON.stringify(r)));
        """)
        await page.goto(f"{url}/chorecontrol{path}")
        await expect(page.locator(f"chorecontrol-panel {show}")).to_be_visible(timeout=20_000)
        return page

    return go


async def shot(page, name):
    if SHOTS:
        await page.wait_for_timeout(300)
        await page.screenshot(path=f"{SHOTS}/{name}.png")


async def fits(page):
    """Nothing runs off the side, and every button can be hit."""
    found = await page.evaluate("""() => {
      const bad = [], all = root => [...root.querySelectorAll('*')]
        .flatMap(e => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])]);
      const panel = all(document).find(e => e.localName === 'chorecontrol-panel');
      const box = panel.getBoundingClientRect();
      for (const e of all(panel.shadowRoot)) {
        const r = e.getBoundingClientRect();
        if (!r.width || e.closest('.party')) continue;
        if (r.right > box.right + 1) bad.push('wide: ' + e.outerHTML.slice(0, 80));
        if (e.localName === 'button' && (r.height < 43.5 || r.width < 43.5))
          bad.push('small: ' + e.textContent.trim());
      }
      return bad;
    }""")
    assert found == []


def column(page, name):
    return page.get_by_role("region", name=name, exact=True)


async def test_a_kid_finishes_a_chore_on_the_wall(family, open_page):
    page = await open_page("wall", "wall")
    await shot(page, "wall")
    await fits(page)
    emma = column(page, "Emma")
    await expect(emma.get_by_role("img", name="0 of 2 done today")).to_be_visible()
    await expect(emma).to_contain_text("Pick something to save for in Rewards")
    await emma.get_by_role("button", name="Make bed: done by Emma").click()
    await expect(page.get_by_role("status")).to_contain_text("Nice one, Emma! +2")
    await expect(page.get_by_role("status")).not_to_contain_text("parent")
    await expect(emma).to_contain_text("32 points")
    await emma.get_by_role("button", name="Read for 20 minutes").click()
    await expect(page.get_by_role("status")).to_contain_text("+5 once a parent has seen it")
    await expect(emma).to_contain_text("All done for today!")
    await expect(emma).to_contain_text("5 more on the way")
    await expect(page.locator(".party")).to_have_count(1)
    await shot(page, "wall-done")
    await page.get_by_role("button", name="Undo").click()
    await expect(emma.get_by_role("button", name="Read for 20 minutes")).to_be_visible()
    await expect(column(page, "Jack").get_by_role("button", name="Make bed")).to_be_visible()
    assert page.problems == []


async def test_sharing_on_the_wall(family, open_page):
    page = await open_page("wall", "wall")
    grabs = column(page, "Up for grabs")
    await grabs.get_by_role("button", name="Empty the dishwasher: Jack did it").click()
    await expect(grabs).not_to_contain_text("dishwasher")
    await expect(column(page, "Jack")).to_contain_text("✓ Empty the dishwasher")

    await grabs.get_by_role("button", name="Garage: Emma", exact=True).click()
    await grabs.get_by_role("button", name="Garage: Cal", exact=True).click()
    await shot(page, "wall-together")
    await grabs.get_by_role("button", name="Done together").click()
    await expect(page.get_by_role("status")).to_contain_text("Emma and Cal! +20 each")
    await grabs.get_by_role("button", name="Garage: Jack helped").click()
    await expect(page.get_by_role("status")).to_contain_text("Thanks for helping, Jack!")
    turn = family.hub.data.board["chores_to_check"][-1]
    assert turn["kids"] == sorted(family.family.values())


async def test_the_wall_has_no_way_to_act_as_a_parent(family, open_page):
    page = await open_page("wall", "wall", "/today")
    await expect(column(page, "Emma")).to_be_visible()
    await expect(page.get_by_role("button", name="Today")).to_have_count(0)
    await expect(page.get_by_role("button", name="Approve")).to_have_count(0)


async def test_rewards_on_the_wall(family, open_page):
    page = await open_page("wall", "wall", "/rewards")
    emma, cal = column(page, "Emma"), column(page, "Cal")
    await shot(page, "wall-rewards")
    await fits(page)
    await expect(cal).to_contain_text("8 to go")
    await cal.get_by_role("button", name="Ice cream: save for this").click()
    await expect(cal).to_contain_text("8 to go for Ice cream")
    await expect(cal).to_contain_text("Saving for this")
    await emma.get_by_role("button", name="Ice cream: get this").click()
    await expect(page.get_by_role("status")).to_contain_text("20 points set aside")
    await expect(emma).to_contain_text("Asked a parent")
    await expect(emma).to_contain_text("10 points")


@pytest.mark.parametrize("size", ["phone", "laptop"])
async def test_a_parents_day(family, open_page, size):
    for chore, kid in (("Read for 20 minutes", "Emma"), ("Read for 20 minutes", "Jack")):
        await family.act("wall", "done", chore=chore, kids=[kid])
    await family.act("wall", "done", chore="Garage", kids=["Emma"])
    await family.act("wall", "redeem", reward="Ice cream", kid="Emma")
    page = await open_page("alex", size)
    status = page.get_by_role("status")
    chores = column(page, "Chores to check (3)")
    await expect(chores).to_be_visible()
    await expect(column(page, "Rewards to OK (1)")).to_contain_text("Spends 20 points, 10 left")
    await shot(page, f"today-{size}")
    await fits(page)

    await page.get_by_role("button", name="Redo Read for 20 minutes, Jack").click()
    await shot(page, f"today-redo-{size}")
    await fits(page)
    await page.get_by_role("textbox", name="Your own note").fill("Two more pages")
    await page.keyboard.press("Enter")
    await expect(status).to_contain_text("still worth full points")
    jack = family.hub.data.kids[family.family["Jack"]]
    assert [i["note"] for i in jack["todo"] if i["timing"] == "redo"] == ["Two more pages"]

    await page.get_by_role("button", name="✓ Emma").focus()
    await page.get_by_role("button", name="Cal", exact=True).click()  # who helped
    await page.get_by_role("button", name="Approve Garage, Emma").click()
    await expect(status).to_contain_text("Say something to Emma and Cal?")
    await page.get_by_role("button", name="Great job!").click()
    await expect(status).to_contain_text("It will show on the wall")
    assert family.points("cal") == 32

    await page.get_by_role("button", name="Approve Read for 20 minutes, Emma").click()
    await expect(column(page, "Rewards to OK (1)")).to_be_visible()
    await page.get_by_role("button", name="Not now: Ice cream, Emma").click()
    await expect(page.get_by_text("Nothing is waiting for you.")).to_be_visible()
    await expect(status).to_contain_text("20 points given back to Emma")
    await page.get_by_role("button", name="Undo").click()
    await page.get_by_role("button", name="Approve Ice cream, Emma").click()
    await expect(page.get_by_text("Nothing is waiting for you.")).to_be_visible()
    assert family.points("emma") == 30 + 20 + 5 - 20
    assert page.problems == []

    await page.get_by_role("button", name="See the wall").click()
    await expect(column(page, "Cal")).to_contain_text("Great job! for: Garage")
    await shot(page, f"wall-{size}")
    await fits(page)


async def test_approve_all_keeps_chores_and_rewards_apart(family, open_page):
    for kid in ("Emma", "Jack"):
        await family.act("wall", "done", chore="Read for 20 minutes", kids=[kid])
    await family.act(None, "adjust_points", kid="Jack", points=20, reason="Start")
    for kid in ("Emma", "Jack"):
        await family.act("wall", "redeem", reward="Ice cream", kid=kid)
    page = await open_page("alex", "phone")
    await page.get_by_role("button", name="Approve all chores").click()
    await expect(page.get_by_text("Chores to check")).to_have_count(0)
    await expect(column(page, "Rewards to OK (2)")).to_be_visible()
    await page.get_by_role("button", name="Approve all rewards").click()
    await expect(page.get_by_text("Nothing is waiting for you.")).to_be_visible()


async def test_a_kids_own_login(family, open_page):
    page = await open_page("emma", "phone")
    await expect(column(page, "Emma")).to_be_visible()
    await expect(column(page, "Jack")).to_have_count(0)
    await shot(page, "kid-phone")
    await fits(page)
    await page.get_by_role("button", name="Garage: Emma did it").click()
    await expect(column(page, "Emma")).to_contain_text("✓ Garage")


async def test_other_screens_follow_at_once(family, open_page):
    wall, phone = await open_page("wall", "wall"), await open_page("alex", "phone")
    await column(wall, "Emma").get_by_role("button", name="Read").click()
    await phone.get_by_role("button", name="Approve Read for 20 minutes, Emma").click()
    await expect(column(wall, "Emma")).to_contain_text("35 points")


async def test_the_wall_looks_after_itself(family, open_page):
    """A new day, a reload of ChoreControl, and a broken database: nobody touches it."""
    page = await open_page("wall", "wall")
    heading = page.locator("chorecontrol-panel h1")
    await expect(heading).to_contain_text("January 4")
    await family.go_to(2027, 1, 5, 0, 0, 2)
    await expect(heading).to_contain_text("January 5")
    await expect(column(page, "Emma").get_by_role("button", name="Make bed")).to_have_count(1)

    entries = family.hass.config_entries
    await entries.async_unload(family.entry.entry_id)
    await expect(page.get_by_role("alert")).to_contain_text("Not connected")
    await shot(page, "wall-offline")
    await entries.async_setup(family.entry.entry_id)
    await expect(page.get_by_role("alert")).to_have_count(0, timeout=20_000)
    await column(page, "Emma").get_by_role("button", name="Make bed").click()
    await expect(column(page, "Emma")).to_contain_text("✓ Make bed")
    assert page.problems == []


async def test_a_strangers_login_is_told_what_to_do(family, open_page):
    page = await open_page("bob", "phone", show=".note h2")
    await expect(page.get_by_text("This login isn't in the family yet")).to_be_visible()
    await expect(page.get_by_role("button", name="Chores", exact=True)).to_have_count(0)


async def test_after_dark(family, open_page):
    page = await open_page("wall", "wall", dark=True)
    await shot(page, "wall-dark")
    background = await column(page, "Emma").evaluate("e => getComputedStyle(e).backgroundColor")
    assert background == "rgb(53, 27, 19)"

    page = await open_page("alex", "phone", "/chores/new", dark=True)
    await button(page, "Clean your room").click()
    await expect(button(page, "Saturday")).to_be_visible()
    await shot(page, "chore-dark")


async def test_a_new_version_reloads_open_screens(family, open_page):
    page = await open_page("wall", "wall")
    loads = []
    page.on("load", lambda _: loads.append(1))
    family.hass.data[panel.VERSION] = "newer"
    await family.act("alex", "adjust_points", kid="Emma", points=1, reason="Hi")
    await expect(column(page, "Emma")).to_contain_text("31 points", timeout=15_000)
    await page.wait_for_timeout(1500)
    assert loads == [1]  # once, even though the old script is still being served


async def test_the_wall_goes_back_to_the_chores(family, open_page):
    page = await open_page("wall", "wall")
    await page.clock.install()
    await column(page, "Up for grabs").get_by_role("button", name="Garage: Emma").click()
    await page.get_by_role("button", name="Rewards").click()
    await expect(column(page, "Up for grabs")).to_have_count(0)
    await page.clock.fast_forward(95_000)
    grabs = column(page, "Up for grabs")
    await expect(grabs).to_be_visible()
    await expect(grabs.get_by_role("button", name="Done")).to_have_count(0)


async def test_a_way_out_when_the_sidebar_is_hidden(family, open_page):
    page = await open_page("wall", "wall")
    await expect(page.get_by_role("button", name="Menu", exact=True)).to_have_count(0)
    await page.evaluate("localStorage.setItem('dockedSidebar', '\"always_hidden\"')")
    await page.reload()
    await page.get_by_role("button", name="Menu", exact=True).click()
    await expect(page.get_by_text("To-do lists")).to_be_visible()
    await shot(page, "menu")


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


@pytest.mark.parametrize("size", ["phone", "laptop"])
async def test_making_a_chore(family, open_page, size):
    page = await open_page("alex", size)
    await button(page, "Chores").click()
    await shot(page, f"chores-{size}")
    await fits(page)
    await button(page, "New chore").click()
    plan = page.get_by_role("complementary", name="What this will do")
    await button(page, "Save chore").click()
    await expect(plan.get_by_role("alert")).to_have_text("Give it a name to save it.")

    await button(page, "Take out the trash").click()  # from the ideas
    await expect(plan).to_contain_text("Emma, Jack and Cal take turns, every Monday. 5 points.")
    await expect(plan.get_by_role("listitem")).to_have_count(6)
    await expect(plan.get_by_role("listitem").nth(1)).to_contain_text("Jan 11")
    await expect(plan.get_by_role("listitem").nth(1)).to_contain_text("Jack")
    await button(page, "Move the first to the end").click()
    await button(page, "Thursday").click()
    await button(page, "Monday").click()
    await expect(plan.get_by_role("listitem").first).to_contain_text("Thu, Jan 7")
    await expect(plan.get_by_role("listitem").first).to_contain_text("Jack")
    # Typed, because Home Assistant has single-letter shortcuts.
    name = page.get_by_role("textbox", name="What")
    await name.click()
    await name.press("ControlOrMeta+a")
    await name.press_sequentially("Recycling, every bin")
    await page.get_by_text("More options").click()
    await page.get_by_role("combobox", name="Keep it open").select_option("2 days more")
    await page.get_by_role("textbox", name="Notes for the kids").fill("Blue bins")
    await button(page, "recycle").click()
    await shot(page, f"chore-{size}")
    await fits(page)
    await button(page, "Save chore").click()
    await expect(page.get_by_role("status")).to_contain_text("Recycling, every bin added")
    await expect(button(page, "Edit Recycling, every bin")).to_be_visible()

    house = family.hub.service.household(SYSTEM)
    made = house["chores"][-1]
    emma, jack, cal = family.family.values()
    want = ("turns", (jack, cal, emma), 5, "Blue bins", "mdi:recycle", True)
    keys = ("who", "kids", "points", "description", "icon", "needs_approval")
    assert tuple(made[k] for k in keys) == want
    assert (made["schedule"]["weekdays"], made["schedule"]["late"]) == ([3], 2)
    assert page.problems == []


async def test_every_kind_of_schedule_survives_the_form(family, open_page):
    """Opening a chore and saving it again must not change it."""
    hub, emma = family.hub, family.family["Emma"]
    today = hub.service.today
    start = today.isoformat()
    kinds = {
        "daily": {"kind": "repeat", "every": 3},
        "weekly": {"kind": "repeat", "unit": "week", "every": 2, "weekdays": [1, 4], "late": 5},
        "monthly": {"kind": "repeat", "unit": "month", "month_day": 31, "early": 4},
        "last day": {"kind": "repeat", "unit": "month", "month_day": -1},
        "first friday": {"kind": "repeat", "unit": "month", "nth": 1, "nth_weekday": 4},
        "ending": {"kind": "repeat", "until": (today + timedelta(40)).isoformat()},
        "once": {"kind": "once", "start": (today + timedelta(9)).isoformat(), "late": None},
        "after": {"kind": "after", "gap": 45},
        "anytime": {"kind": "anytime", "gap": 0},
        "anytime once": {"kind": "anytime"},
    }
    for name, when in kinds.items():
        await hub.async_act(
            None,
            hub.service.save_chore,
            name=name,
            who="each",
            kids=[emma],
            points=3,
            schedule={"start": start, **when},
            auto_approve_days=5,
        )
    before = hub.service.household(SYSTEM)["chores"]
    page = await open_page("alex", "laptop", "/chores")
    for name in kinds:
        await button(page, f"Edit {name}").click()
        await expect(page.get_by_role("complementary")).to_contain_text(name)
        await button(page, "Save changes").click()
        await expect(page.get_by_role("status")).to_contain_text(f"{name} saved")
    assert hub.service.household(SYSTEM)["chores"] == before


async def test_looking_after_chores(family, open_page):
    page, wall = await open_page("alex", "phone", "/chores"), await open_page("wall", "wall")
    status = page.get_by_role("status")
    beds = wall.get_by_role("button", name="Make bed: done by")
    await expect(beds).to_have_count(3)
    await button(page, "Pause Make bed").click()
    await expect(beds).to_have_count(0)
    await expect(page.get_by_text("Make bed (paused)")).to_be_visible()
    await button(page, "Resume Make bed").click()
    await expect(beds).to_have_count(3)
    await button(page, "Delete Make bed").click()
    await expect(beds).to_have_count(0)
    await status.get_by_role("button", name="Undo").click()
    await expect(beds).to_have_count(3)
    await button(page, "Edit Make bed").click()
    await button(page, "✓ Cal").click()
    await button(page, "20").click()
    await button(page, "Save changes").click()
    await expect(beds).to_have_count(2)
    await expect(column(wall, "Emma")).to_contain_text("20 points")
    await page.go_back()
    await expect(button(page, "Edit Make bed")).to_be_visible()


async def test_what_a_parent_can_do_about_todays_chores(family, open_page):
    page = await open_page("alex", "phone")
    status = page.get_by_role("status")
    grabs, emma = column(page, "Up for grabs"), column(page, "Emma")
    await grabs.get_by_role("button", name="Empty the dishwasher").click()
    await shot(page, "today-choices")
    await fits(page)
    await button(page, "Give to Emma").click()
    await expect(status).to_contain_text("Empty the dishwasher is Emma's this time")
    await emma.get_by_role("button", name="Empty the dishwasher").click()
    await button(page, "Skip this time").click()
    await expect(emma).not_to_contain_text("dishwasher")
    await status.get_by_role("button", name="Undo").click()
    await expect(emma).to_contain_text("dishwasher")
    await emma.get_by_role("button", name="Read for 20 minutes").click()
    await button(page, "Emma did it").click()
    await expect(status).to_contain_text("Done and approved, because you're a parent. +5 for Emma")
    assert family.points("emma") == 35
    await button(page, "See the wall").click()
    await page.get_by_role("button", name="Read for 20 minutes: done by Jack").click()
    await expect(status).to_contain_text("Done and approved, because you're a parent. +5 for Jack")
    await page.get_by_role("button", name="Make bed: done by Jack").click()
    await expect(status).to_contain_text("Nice one, Jack! +2")  # nobody checks that one


@pytest.mark.parametrize("size", ["phone", "laptop"])
async def test_rewards_are_made_changed_and_removed(family, open_page, size):
    page = await open_page("alex", size, "/rewards")
    await shot(page, f"rewards-{size}")
    await fits(page)
    await button(page, "New reward").click()
    await button(page, "Choose dinner").click()
    await page.get_by_role("spinbutton", name="Cost").fill("45")
    await page.get_by_text("More options").click()
    await page.get_by_role("combobox", name="Most per kid").select_option("2")
    await shot(page, f"reward-{size}")
    await fits(page)
    await button(page, "Save reward").click()
    row = page.get_by_text("45 points · each kid once every 7 days · 2 per kid")
    await expect(row).to_be_visible()
    await button(page, "Edit Choose dinner").click()
    await button(page, "50").click()
    await button(page, "Save changes").click()
    await expect(page.get_by_text("50 points · each kid once every 7 days")).to_be_visible()
    await button(page, "Delete Ice cream").click()
    await expect(button(page, "Edit Ice cream")).to_have_count(0)
    await page.get_by_text("Deleted (1)").click()
    await button(page, "Bring back Ice cream").click()
    await expect(button(page, "Edit Ice cream")).to_be_visible()
    assert page.problems == []


@pytest.mark.parametrize("size", ["phone", "laptop"])
async def test_the_family_page(family, open_page, size):
    page = await open_page("alex", size, "/family")
    status = page.get_by_role("status")
    await shot(page, f"family-{size}")
    await fits(page)
    await button(page, "Add a kid").click()
    await page.get_by_role("textbox", name="Name").fill("Dee")
    await page.get_by_role("spinbutton", name="Starting points").fill("40")
    await button(page, "purple").click()
    await button(page, "Add").first.click()
    await expect(status).to_contain_text("Dee added")
    assert family.points("dee") == 40

    await button(page, "Points: Dee").click()
    await button(page, "Great attitude").click()
    await button(page, "Add").first.click()
    await expect(status).to_contain_text("5 points for Dee")
    await button(page, "History: Dee").click()
    entries = page.get_by_role("list", name="Points history").get_by_role("listitem")
    await expect(entries.first).to_contain_text("Great attitude")
    await expect(entries.first).to_contain_text("+5 = 45")
    await expect(entries.last).to_contain_text("Starting points")
    await shot(page, f"family-history-{size}")
    await status.get_by_role("button", name="Undo").click()
    await expect(entries).to_have_count(1)

    await button(page, "Edit: Dee").click()
    await page.get_by_role("combobox", name="Login").select_option("bob")
    await shot(page, f"family-edit-{size}")
    await fits(page)
    await button(page, "Save").click()
    await expect(page.get_by_text("Signs in as bob")).to_be_visible()
    await button(page, "Edit: Dee").click()
    await button(page, "Remove from the family").click()
    await button(page, "Yes, remove").click()
    await expect(button(page, "Edit: Dee")).to_have_count(0)
    assert page.problems == []


async def test_days_off_and_shared_screens(family, open_page):
    page, wall = await open_page("alex", "phone", "/family"), await open_page("wall", "wall")
    today = family.hub.service.today
    await page.get_by_label("First day").fill(today.isoformat())
    await page.get_by_label("Last day").fill((today + timedelta(3)).isoformat())
    await button(page, "Add").click()
    await expect(column(wall, "Emma")).to_contain_text("Day off!")
    await button(page, "End now").click()
    await expect(column(wall, "Emma")).to_contain_text("Make bed")

    await page.get_by_role("checkbox", name="wall").uncheck()
    await expect(wall.get_by_text("This login isn't in the family yet")).to_be_visible()
    await page.get_by_role("checkbox", name="wall").check()
    await expect(column(wall, "Emma")).to_be_visible(timeout=40_000)


async def test_a_first_evening(home, open_empty):
    """No chores yet: the page says where to begin."""
    page = await open_empty("alex", "phone")
    await button(page, "Add a chore").click()
    await button(page, "Make your bed").click()
    await button(page, "Save chore").click()
    await expect(page.get_by_role("status")).to_contain_text("Make your bed added")
    await button(page, "Today").click()
    await expect(column(page, "Emma")).to_contain_text("Make your bed")


async def test_only_parents_reach_the_setup_pages(family, open_page):
    for who, path in (("wall", "/chores/new"), ("emma", "/rewards/new"), ("wall", "/family")):
        page = await open_page(who, "phone", path)
        await expect(column(page, "Emma")).to_be_visible()
        for name in ("New chore", "New reward", "Save chore", "Save reward", "Add a kid"):
            await expect(button(page, name)).to_have_count(0)


async def test_notification_settings(family, open_page, add_phone):
    phone = await add_phone("alex", "Pixel 9")
    await add_phone("alex", "Tablet")
    page = await open_page("alex", "phone", "/family")
    section = column(page, "Notifications")
    await section.scroll_into_view_if_needed()
    await expect(section).to_contain_text("Pixel 9, Tablet")
    await expect(section).to_contain_text("Sign in to the Home Assistant app on it as emma")
    await shot(page, "notifications")
    await fits(page)
    await button(page, "Send Alex a test").click()
    await expect(page.get_by_role("status")).to_contain_text("Sent.")
    assert phone.showing["test"]["title"] == "It works!"
    choice = section.get_by_role("combobox", name="Notifications for Alex")
    await choice.select_option("Pixel 9")
    await expect(page.get_by_role("status")).to_contain_text("Alex: saved")
    await section.get_by_role("checkbox").check()
    at = section.get_by_label("At", exact=True)
    await at.fill("18:15")
    await at.press("Tab")
    await expect(page.get_by_role("status")).to_contain_text("Reminder saved")
    data = family.hub.service.household(SYSTEM)
    assert data["reminder"] == "18:15"
    assert data["members"][0]["notify"]
    assert page.problems == []


@pytest.fixture
async def open_card(family, open_page):
    """Open a dashboard that holds our card, as someone."""
    assert await async_setup_component(family.hass, "lovelace", {})
    admin = await family.socket("alex")
    board = {"url_path": "family-board", "title": "Family", "mode": "storage"}
    assert (await admin.ask("lovelace/dashboards/create", **board))["success"]

    async def go(who, size, dark=False, show="nav", **config):
        page = await open_page(who, size, dark=dark, show=show)
        card = {"type": "custom:chorecontrol-card", **config}
        views = {"views": [{"title": "Home", "cards": [card]}]}
        saved = await admin.ask("lovelace/config/save", url_path="family-board", config=views)
        assert saved["success"]
        base = page.url.split("/chorecontrol")[0]
        await page.goto(f"{base}/family-board/0")
        await expect(page.locator("chorecontrol-card h2")).to_be_visible(timeout=20_000)
        return page

    return go


@pytest.mark.parametrize("size", ["phone", "laptop"])
async def test_the_dashboard_card(family, open_card, size):
    page = await open_card("alex", size, dark=size == "laptop")
    emma = column(page, "Emma")
    await expect(emma).to_contain_text("30 points")
    await expect(emma).to_contain_text("0 of 2 done today")
    await family.act("wall", "done", chore="Read for 20 minutes", kids=["Emma"])
    await family.act("wall", "done", chore="Read for 20 minutes", kids=["Jack"])
    await family.act("emma", "redeem", reward="Ice cream")
    await expect(page.get_by_role("region", name="Waiting for you")).to_contain_text("Ice cream")
    await shot(page, f"card-{size}")
    await button(page, "Approve Ice cream, Emma").click()
    await button(page, "Approve all 2 chores").click()
    await expect(page.get_by_role("region", name="Waiting for you")).to_have_count(0)
    await button(page, "Make bed: done by Emma").click()
    await expect(emma).to_contain_text("All done for today!")
    assert family.points("emma") == 17
    await button(page, "Undo").click()
    await expect(emma).to_contain_text("1 of 2 done today")
    await button(page, "Open").click()
    await expect(page.locator("chorecontrol-panel nav")).to_be_visible()


async def test_the_card_for_everyone_else(family, open_card):
    await family.act("wall", "done", chore="Read for 20 minutes", kids=["Jack"])
    page = await open_card("emma", "phone")
    await expect(button(page, "Make bed: done by Emma")).to_be_visible()
    await expect(button(page, "Make bed: done by Jack")).to_have_count(0)
    await expect(page.get_by_role("region", name="Waiting for you")).to_have_count(0)
    page = await open_card("wall", "phone", kid="jack", chores=False)
    await expect(column(page, "Jack")).to_contain_text("1 of 2 done today")
    await expect(column(page, "Emma")).to_have_count(0)
    await expect(button(page, "Make bed: done by Jack")).to_have_count(0)
    page = await open_card("bob", "phone", show="h2")
    await expect(page.get_by_text("This login isn't in the family yet")).to_be_visible()
