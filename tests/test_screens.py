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

from custom_components.chorecontrol import panel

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
def open_page(family, browser):
    """Open ChoreControl as someone, at one of the sizes."""

    async def go(who: str, size: str, path: str = "", dark: bool = False, show: str = "nav"):
        home = family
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

    await page.get_by_role("button", name="Chores", exact=True).click()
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
