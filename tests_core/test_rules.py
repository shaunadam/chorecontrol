"""Every bug from the 1.x review, and the rules agreed for 2.0."""

import json
import sqlite3
import threading
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import core
import pytest
from core import (
    Actor,
    Conflict,
    CoreError,
    Invalid,
    NotAllowed,
    NotFound,
    Schedule,
    Service,
    Store,
    store,
)

MON = {"unit": "week", "weekdays": (0,)}


# Found broken in 1.x


def test_cant_be_done_months_early(fam):
    chore = fam.chore(schedule={"kind": "once", "start": date(2027, 3, 1)})
    assert fam.open(chore) == []
    with pytest.raises(Conflict):
        fam.app.done(fam.wall, chore, "2027-03-01", fam.emma, [fam.emma])


def test_cant_do_someone_elses_copy(fam):
    item = next(i for i in fam.open(fam.chore()) if i["kid"] == fam.emma)
    with pytest.raises(NotAllowed):
        fam.do(item, fam.jack)
    with pytest.raises(NotAllowed):
        fam.do(item, fam.emma, actor=fam.as_jack)


def test_no_approval_means_points_straight_away(fam):
    fam.do(fam.open(fam.chore(needs_approval=False))[0])
    assert fam.points(fam.emma) == 5
    assert fam.board()["chores_to_check"] == []


def test_partly_done_together_is_kept_overnight_and_paid(fam):
    chore = fam.chore(who="together", schedule={"kind": "once"}, points=20)
    turn = fam.do(fam.open(chore)[0], fam.emma)["turn"]
    fam.sleep(10)
    fam.app.approve(fam.parent, [turn])
    assert (fam.points(fam.emma), fam.points(fam.jack)) == (20, 0)


def test_sent_back_the_next_morning_can_still_be_redone(fam):
    chore = fam.chore(who="together", schedule=MON)
    turn = fam.do(fam.open(chore)[0], fam.emma, fam.jack)["turn"]
    fam.sleep()
    fam.app.redo(fam.parent, turn, "The corner")
    fam.sleep()
    item = fam.kid(fam.jack)["todo"][0]
    assert (item["timing"], item["note"], item["points"]) == ("redo", "The corner", 5)
    fam.do(item, fam.emma, fam.jack)
    fam.app.approve(fam.parent, [turn])
    assert fam.points(fam.emma) == fam.points(fam.jack) == 5


@pytest.mark.parametrize("wait", [0, 1])
def test_a_redo_is_late_only_if_the_first_try_was(fam, wait):
    chore = fam.chore(schedule={**MON, "late": 2}, kids=[fam.emma])
    fam.sleep(wait)
    turn = fam.do(fam.open(chore)[0])["turn"]
    fam.sleep()
    fam.app.redo(fam.parent, turn)
    fam.do(fam.open(chore)[0])
    assert fam.store.turns()[0].late is bool(wait)


def test_an_unknown_role_can_do_nothing(fam):
    item = fam.open(fam.chore())[0]
    with pytest.raises(NotAllowed):
        fam.do(item, actor=Actor("nobody"))


def test_a_redo_runs_out_eventually(fam):
    chore = fam.chore(schedule=MON, kids=[fam.emma])
    fam.app.redo(fam.parent, fam.do(fam.open(chore)[0])["turn"])
    fam.sleep(2)
    assert fam.open(chore) == []
    assert fam.states(chore) == ["missed"]


PARENT_ONLY = [
    lambda f, a, t: f.app.approve(a, [t]),
    lambda f, a, t: f.app.redo(a, t),
    lambda f, a, t: f.app.thank(a, t, "Hi"),
    lambda f, a, _: f.app.adjust(a, f.emma, 9999, "Please"),
    lambda f, a, _: f.app.history(a, f.emma),
    lambda f, a, _: f.app.set_reminder(a, "17:30"),
    lambda f, a, _: f.app.save_chore(a, name="Free points"),
    lambda f, a, _: f.app.archive_chore(a, 1),
    lambda f, a, _: f.app.pause_chore(a, 1),
    lambda f, a, _: f.app.resume_chore(a, 1),
    lambda f, a, _: f.app.skip(a, 1, "2027-01-04", 2),
    lambda f, a, _: f.app.hand_over(a, 1, "2027-01-04", 2, 3),
    lambda f, a, _: f.app.save_reward(a, name="Pony", cost=0),
    lambda f, a, _: f.app.archive_reward(a, 1),
    lambda f, a, _: f.app.approve_rewards(a, [1]),
    lambda f, a, _: f.app.decline_reward(a, 1),
    lambda f, a, _: f.app.save_member(a, name="Me", role="parent"),
    lambda f, a, _: f.app.archive_member(a, 1),
    lambda f, a, _: f.app.set_screens(a, ["x"]),
    lambda f, a, _: f.app.add_holiday(a, f.today, f.today),
    lambda f, a, _: f.app.end_holiday(a, 1),
    lambda f, a, _: f.app.export(a),
    lambda f, a, _: f.app.load(a, {}),
    lambda f, a, _: f.app.household(a),
]


@pytest.mark.parametrize("act", PARENT_ONLY)
def test_kids_and_the_wall_are_refused_everything_parents_do(fam, act):
    turn = fam.do(fam.open(fam.chore())[0])["turn"]
    before = fam.store.export()
    for actor in (fam.as_emma, fam.wall, Actor("nobody")):
        with pytest.raises(NotAllowed):
            act(fam, actor, turn)
    assert fam.store.export() == before


def test_every_parent_action_is_in_that_list():
    """A new action must be added above, or deliberately listed as open to kids."""
    kids_can = {
        "undo_done",
        "rewards",
        "calendar",
        "logins",
        "reach",
        "describe",
        "done",
        "ask",
        "set_goal",
        "undo",
        "board",
        "upcoming",
        "preview",
        "rollover",
        "today",
        "actor_for",
    }
    names = {n for n in vars(Service) if not n.startswith("_")}
    covered = {n for act in PARENT_ONLY for n in act.__code__.co_names}
    assert names - kids_can <= covered


def test_an_edited_chore_leaves_no_old_dates(fam):
    chore = fam.chore(schedule={**MON, "late": 5}, kids=[fam.emma])
    fam.sleep()
    fam.app.save_chore(
        fam.parent, chore, schedule=Schedule("repeat", fam.today, unit="week", weekdays=(3,))
    )
    assert fam.open(chore) == []
    fam.sleep()
    fam.sleep()
    assert [i["due"] for i in fam.open(chore)] == ["2027-01-07"]
    assert fam.states(chore) == []


@pytest.mark.parametrize("edited", [True, False])
def test_a_new_or_changed_chore_is_never_overdue_at_once(fam, edited):
    thursdays = Schedule("repeat", fam.today, unit="week", weekdays=(3,), late=3)
    if edited:
        chore = fam.chore(schedule={**MON, "late": 0}, kids=[fam.emma], bonus=True)
    fam.go_to(date(2027, 1, 8))  # a Friday
    if edited:
        fam.app.save_chore(fam.parent, chore, schedule=thursdays, bonus=False)
    else:
        chore = fam.app.save_chore(
            fam.parent, name="Bins", who="each", kids=[fam.emma], points=1, schedule=thursdays
        )
    assert fam.open(chore) == []
    fam.go_to(date(2027, 1, 14))
    assert [i["due"] for i in fam.open(chore)] == ["2027-01-14"]
    assert fam.states(chore) == []


def test_late_edit_doesnt_drop_what_is_still_open(fam):
    chore = fam.chore(schedule={**MON, "late": 5}, kids=[fam.emma])
    fam.sleep()
    fam.app.save_chore(fam.parent, chore, name="New name", points=7)
    assert [(i["name"], i["points"], i["timing"]) for i in fam.open(chore)] == [
        ("New name", 7, "late")
    ]


# Carrot, not stick


def test_late_work_earns_full_points(fam):
    chore = fam.chore(schedule={**MON, "late": 3}, kids=[fam.emma], needs_approval=False)
    fam.sleep(3)
    fam.do(fam.open(chore)[0])
    assert fam.points(fam.emma) == 5


def test_missing_a_chore_costs_nothing_and_only_parents_hear(fam):
    fam.app.adjust(fam.parent, fam.emma, 10, "Start")
    fam.chore(schedule=MON, kids=[fam.emma])
    fam.sleep()
    assert fam.points(fam.emma) == 10
    assert [s["kid_id"] for s in fam.board()["slipped"]] == [fam.emma]
    for actor in (fam.wall, fam.as_emma):
        assert not {"slipped", "chores_to_check", "rewards_to_ok"} & set(fam.app.board(actor))


def test_a_bonus_is_never_missed_or_counted_against_the_day(fam):
    chore = fam.chore(bonus=True, kids=[fam.emma])
    assert (fam.kid(fam.emma)["total"], len(fam.kid(fam.emma)["bonus"])) == (0, 1)
    fam.sleep(5)
    fam.board()
    assert fam.states(chore) == []


def test_together_pays_everyone_in_full(fam):
    chore = fam.chore(who="together", points=20)
    item = fam.open(chore)[0]
    turn = fam.do(item, fam.emma)["turn"]
    assert [j["turn_id"] for j in fam.board()["can_join"]] == [turn]
    fam.do(item, fam.jack, actor=fam.as_jack)  # a late helper
    with pytest.raises(Conflict):
        fam.do(item, fam.jack)
    fam.app.approve(fam.parent, [turn], thanks="Great team")
    assert fam.points(fam.emma) == fam.points(fam.jack) == 20
    assert fam.kid(fam.jack)["thanks"] == [{"words": "Great team", "name": "Chore"}]
    fam.sleep(2)
    assert fam.kid(fam.jack)["thanks"] == []


def test_a_parent_can_correct_who_helped(fam):
    turn = fam.do(fam.open(fam.chore(who="together"))[0], fam.emma, fam.jack)["turn"]
    fam.app.approve(fam.parent, [turn], kids=[fam.jack])
    assert (fam.points(fam.emma), fam.points(fam.jack)) == (0, 5)


# Who


def test_anyone_goes_to_the_first(fam):
    item = fam.open(fam.chore(who="anyone"))[0]
    fam.do(item, fam.jack)
    with pytest.raises(Conflict):
        fam.do(item, fam.emma)
    with pytest.raises(Invalid):
        fam.do(fam.open(fam.chore(who="anyone"))[0], fam.emma, fam.jack)


def test_only_one_of_two_simultaneous_clicks_wins(fam):
    item = fam.open(fam.chore(who="anyone", needs_approval=False))[0]
    results = []

    def click(kid):
        try:
            fam.do(item, kid)
            results.append("won")
        except Conflict:
            results.append("lost")

    threads = [threading.Thread(target=click, args=(k,)) for k in (fam.emma, fam.jack) * 5]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sorted(results) == ["lost"] * 9 + ["won"]
    assert fam.points(fam.emma) + fam.points(fam.jack) == 5


def test_turns_rotate_even_when_one_is_missed(fam):
    chore = fam.chore(who="turns", schedule=MON)
    seen = []
    for week in range(4):
        item = fam.open(chore)[0]
        seen.append(item["kid"])
        if week != 1:
            fam.do(item)
        fam.sleep(7)
    assert seen == [fam.emma, fam.jack, fam.emma, fam.jack]
    with pytest.raises(NotAllowed):
        fam.do(fam.open(chore)[0], fam.jack)


def test_handing_over_one_turn(fam):
    chore = fam.chore(who="turns", schedule={**MON, "early": 2})
    item = fam.open(chore)[0]
    fam.app.hand_over(fam.parent, chore, item["period"], item["slot"], fam.jack)
    item = fam.open(chore)[0]
    assert item["kid"] == fam.jack
    fam.do(item)
    fam.sleep(7)
    assert fam.open(chore)[0]["kid"] == fam.jack  # next week is unaffected


def test_a_handed_over_turn_can_be_missed(fam):
    chore = fam.chore(who="turns", schedule=MON)
    fam.app.hand_over(fam.parent, chore, "2027-01-04", 0, fam.jack)
    fam.sleep()
    assert [s["kid_id"] for s in fam.board()["slipped"]] == [fam.jack]
    assert fam.states(chore) == ["missed"]


def test_switching_who_doesnt_ask_again_for_work_already_done(fam):
    chore = fam.chore(who="anyone")
    fam.do(fam.open(chore)[0], fam.emma)
    fam.app.save_chore(fam.parent, chore, who="each")
    assert fam.open(chore) == []


# When


def test_early_then_not_again(fam):
    chore = fam.chore(schedule={"unit": "week", "weekdays": (3,), "early": 3}, kids=[fam.emma])
    item = fam.open(chore)[0]
    assert item["timing"] == "early"
    fam.do(item)
    for _ in range(5):
        assert fam.open(chore) == []
        fam.sleep()


def test_after_its_done_counts_from_the_last_time(fam):
    chore = fam.chore(who="turns", schedule={"kind": "after", "gap": 3})
    fam.sleep(2)
    item = fam.open(chore)[0]
    assert (item["timing"], item["kid"]) == ("late", fam.emma)
    fam.do(item)
    fam.sleep(2)
    assert fam.open(chore) == []
    fam.sleep()
    assert (fam.open(chore)[0]["timing"], fam.open(chore)[0]["kid"]) == ("today", fam.jack)
    fam.sleep(100)
    assert len(fam.open(chore)) == 1  # stays open, never missed


def test_after_its_done_waits_while_being_redone(fam):
    chore = fam.chore(kids=[fam.emma], schedule={"kind": "after", "gap": 1})
    fam.app.redo(fam.parent, fam.do(fam.open(chore)[0])["turn"])
    fam.sleep(5)
    assert [i["timing"] for i in fam.open(chore)] == ["redo"]


@pytest.mark.parametrize(
    ("gap", "expected"), [(None, [1, 0, 0, 0]), (0, [1, 1, 1, 1]), (2, [1, 0, 0, 1])]
)
def test_anytime(fam, gap, expected):
    chore = fam.chore(who="anyone", schedule={"kind": "anytime", "gap": gap})
    seen = [len(fam.open(chore))]
    fam.do(fam.open(chore)[0], fam.emma)
    for _ in range(3):
        seen.append(len(fam.open(chore)))
        fam.sleep()
    assert seen == expected


def test_pausing_hides_a_chore_and_nothing_is_missed(fam):
    chore = fam.chore(kids=[fam.emma])
    fam.app.pause_chore(fam.parent, chore)
    fam.app.pause_chore(fam.parent, chore)
    fam.sleep(5)
    assert fam.open(chore) == []
    fam.app.resume_chore(fam.parent, chore)
    assert [i["timing"] for i in fam.open(chore)] == ["today"]
    assert fam.states(chore) == []


def test_holiday(fam):
    daily = fam.chore(kids=[fam.emma])
    once = fam.chore(kids=[fam.emma], schedule={"kind": "once", "start": date(2027, 1, 6)})
    first = fam.today + timedelta(days=1)
    holiday = fam.app.add_holiday(fam.parent, first, first + timedelta(days=9))
    fam.do(fam.open(daily)[0])
    fam.sleep(3)
    assert fam.board()["holiday"] and fam.open(daily) == fam.open(once) == []
    fam.app.end_holiday(fam.parent, holiday)
    assert [i["timing"] for i in fam.open(daily) + fam.open(once)] == ["today", "today"]
    assert fam.states(daily) == ["waiting"]


def test_skip_then_undo(fam):
    chore = fam.chore(kids=[fam.emma])
    action = fam.app.skip(fam.parent, chore, "2027-01-04", fam.emma)["action"]
    assert fam.open(chore) == []
    fam.app.undo(fam.parent, action)
    assert len(fam.open(chore)) == 1


def test_auto_approve(fam):
    fam.do(fam.open(fam.chore(auto_approve_days=2))[0])
    fam.sleep()
    fam.board()
    assert fam.points(fam.emma) == 0
    fam.sleep()
    fam.board()
    assert fam.points(fam.emma) == 5


def test_today_is_the_familys_day_not_utc(fam):
    chore = fam.chore(kids=[fam.emma])
    fam.time = datetime(
        2027, 1, 4, 23, 59, tzinfo=ZoneInfo("America/Edmonton")
    )  # already the 5th in UTC
    assert fam.open(chore)[0]["due"] == "2027-01-04"


# Points and rewards


def test_reward_points_are_held_then_returned(fam):
    fam.app.adjust(fam.parent, fam.emma, 50, "Start")
    reward = fam.app.save_reward(fam.parent, name="Ice cream", cost=40, cooldown_days=7)
    asked = fam.app.ask(fam.as_emma, reward, fam.emma)["redemption"]
    assert fam.points(fam.emma) == 10
    with pytest.raises(Conflict, match="already asked"):
        fam.app.ask(fam.wall, reward, fam.emma)
    fam.app.decline_reward(fam.parent, asked)
    assert fam.points(fam.emma) == 50
    asked = fam.app.ask(fam.wall, reward, fam.emma)["redemption"]
    fam.app.approve_rewards(fam.parent, [asked])
    fam.app.adjust(fam.parent, fam.emma, 50, "More")
    with pytest.raises(Conflict, match="in 7 days"):
        fam.app.ask(fam.wall, reward, fam.emma)
    with pytest.raises(Conflict, match="40 more points"):
        fam.app.ask(fam.wall, reward, fam.jack)
    with pytest.raises(NotAllowed):
        fam.app.ask(fam.as_jack, reward, fam.emma)


def test_reward_limits(fam):
    for kid in (fam.emma, fam.jack):
        fam.app.adjust(fam.parent, kid, 50, "Start")
    reward = fam.app.save_reward(
        fam.parent, name="Sticker", cost=1, max_per_kid=2, max_total=3, needs_approval=False
    )
    for _ in range(2):
        fam.app.ask(fam.wall, reward, fam.emma)
    with pytest.raises(Conflict, match="as many times"):
        fam.app.ask(fam.wall, reward, fam.emma)
    fam.app.ask(fam.wall, reward, fam.jack)
    with pytest.raises(Conflict, match="none of these left"):
        fam.app.ask(fam.wall, reward, fam.jack)


def test_points_cant_go_below_zero(fam):
    chore = fam.chore(kids=[fam.emma], needs_approval=False)
    action = fam.do(fam.open(chore)[0])["action"]
    fam.app.ask(fam.wall, fam.app.save_reward(fam.parent, name="Gum", cost=5), fam.emma)
    with pytest.raises(Conflict, match="already been spent"):
        fam.app.undo(fam.parent, action)
    with pytest.raises(Conflict):
        fam.app.adjust(fam.parent, fam.emma, -1, "Oops")
    assert fam.points(fam.emma) == 0 and fam.states(chore) == ["approved"]


def test_approving_twice_pays_once(fam):
    turns = [fam.do(i)["turn"] for i in fam.open(fam.chore())]
    fam.app.approve(fam.parent, [*turns, *turns])
    with pytest.raises(Conflict):
        fam.app.approve(fam.parent, turns)
    assert fam.points(fam.emma) == 5


def test_approve_all_is_all_or_nothing(fam):
    turn = fam.do(fam.open(fam.chore())[0])["turn"]
    with pytest.raises(NotFound):
        fam.app.approve(fam.parent, [turn, 999])
    assert fam.points(fam.emma) == 0 and len(fam.board()["chores_to_check"]) == 1


def test_undo_goes_back_step_by_step(fam):
    chore = fam.chore(kids=[fam.emma])
    did = fam.do(fam.open(chore)[0])
    ok = fam.app.approve(fam.parent, [did["turn"]])
    with pytest.raises(Conflict):  # a parent has dealt with it since
        fam.app.undo(fam.wall, did["action"])
    fam.app.undo(fam.parent, ok["action"])
    assert fam.points(fam.emma) == 0
    with pytest.raises(Conflict):
        fam.app.undo(fam.parent, ok["action"])
    fam.app.undo(fam.wall, did["action"])
    assert len(fam.open(chore)) == 1


def test_who_may_undo(fam):
    did = fam.do(fam.open(fam.chore(kids=[fam.emma]))[0], actor=fam.as_emma)
    with pytest.raises(NotAllowed):
        fam.app.undo(fam.as_jack, did["action"])
    fam.sleep()
    with pytest.raises(NotAllowed):
        fam.app.undo(fam.as_emma, did["action"])
    fam.app.undo(fam.parent, did["action"])


def test_the_ledger_cant_be_rewritten(fam):
    fam.app.adjust(fam.parent, fam.emma, 5, "Start")
    for sql in ("UPDATE ledger SET delta = 9", "DELETE FROM ledger"):
        with pytest.raises(sqlite3.IntegrityError):
            fam.store.run(sql)


# People


def test_logins(fam):
    fam.app.save_member(fam.parent, fam.emma, ha_user_id="abc")
    fam.app.set_screens(fam.parent, ["wall"])
    assert fam.app.actor_for("abc") == fam.as_emma
    assert fam.app.actor_for("wall") == fam.wall
    for unknown in (None, "", "xyz"):
        with pytest.raises(NotAllowed):
            fam.app.actor_for(unknown)
    with pytest.raises(Invalid):
        fam.app.save_member(fam.parent, fam.jack, ha_user_id="abc")
    with pytest.raises(Invalid):
        fam.app.set_screens(fam.parent, ["abc"])


def test_removing_a_kid_keeps_history(fam):
    chore = fam.chore(who="turns", needs_approval=False)
    fam.do(fam.open(chore)[0])
    fam.app.archive_member(fam.parent, fam.emma)
    fam.sleep()
    assert fam.open(chore)[0]["kid"] == fam.jack
    assert fam.points(fam.emma) == 5


def test_deleting_a_chore_keeps_points_and_waiting_work(fam):
    chore = fam.chore(kids=[fam.emma])
    turn = fam.do(fam.open(chore)[0])["turn"]
    fam.app.archive_chore(fam.parent, chore)
    fam.sleep()
    fam.app.approve(fam.parent, [turn])
    assert fam.points(fam.emma) == 5 and fam.open(chore) == []
    fam.app.archive_chore(fam.parent, chore, archived=False)
    assert len(fam.open(chore)) == 1


def test_starting_points(fam):
    kid = fam.app.save_member(fam.parent, name="Sam", role="kid", points=75)
    assert fam.points(kid) == 75


@pytest.mark.parametrize(
    "values",
    [
        {"name": " "},
        {"points": -1},
        {"points": 1.5},
        {"points": True},
        {"who": "us"},
        {"kids": []},
        {"kids": [999]},
        {"kids": [1]},
        {"colour": "red"},
    ],
)
def test_bad_chores_are_refused_and_nothing_is_saved(fam, values):
    chore = fam.chore()
    before = fam.store.chores()
    with pytest.raises(CoreError):
        fam.app.save_chore(fam.parent, chore, **values)
    assert fam.store.chores() == before


# The file


def test_export_and_import(fam, make):
    fam.do(fam.open(fam.chore())[0])
    fam.app.adjust(fam.parent, fam.emma, 5, "Start")
    saved = json.loads(json.dumps(fam.app.export(fam.parent)))
    other = make()
    other.app.load(other.parent, saved)
    assert other.store.export() == saved
    assert other.points(other.emma) == 5
    with pytest.raises(sqlite3.IntegrityError):
        other.store.run("DELETE FROM ledger")


def test_a_damaged_import_changes_nothing(fam):
    fam.chore()
    good = fam.store.export()
    bad = json.loads(json.dumps(good))
    bad["tables"]["chore_member"][0]["member_id"] = 999
    for data in (
        bad,
        {},
        {"chorecontrol": 99, "tables": {}},
        {"chorecontrol": 1, "tables": {"x": []}},
        [],
    ):
        with pytest.raises(Invalid):
            fam.store.load(data)
    assert fam.store.export() == good


def test_reopening_and_newer_files(fam):
    fam.chore()
    before = fam.store.export()
    fam.store.close()
    fam.store = Store(fam.store.path)
    assert fam.store.export() == before
    fam.store.run("PRAGMA user_version = 99")
    with pytest.raises(CoreError, match="newer version"):
        Store(fam.store.path)


def test_a_failed_upgrade_leaves_the_file_as_it_was(fam, monkeypatch):
    fam.chore()
    before = fam.store.export()
    fam.store.close()
    monkeypatch.setattr(store, "MIGRATIONS", (*store.MIGRATIONS, "CREATE TABLE x (y); NONSENSE;"))
    monkeypatch.setattr(store, "VERSION", 2)
    with pytest.raises(sqlite3.Error):
        Store(fam.store.path)
    monkeypatch.undo()
    fam.store = Store(fam.store.path)
    assert fam.store.export() == before


def test_core_never_imports_home_assistant():
    for file in Path(core.__file__).parent.glob("*.py"):
        assert "homeassistant" not in file.read_text(), file.name


def test_preview_matches_what_happens(fam):
    when = Schedule("repeat", fam.today, unit="week", every=2, weekdays=(1, 4))
    shown = fam.app.preview(when, "turns", [fam.emma, fam.jack])
    chore = fam.app.save_chore(
        fam.parent, name="Bins", who="turns", kids=[fam.emma, fam.jack], points=1, schedule=when
    )
    real = []
    while len(real) < 6:
        real += [{"due": i["due"], "kids": [i["kid"]]} for i in fam.open(chore)]
        fam.sleep()
    assert real == shown


def test_upcoming(fam):
    chore = fam.chore(who="turns", schedule={**MON, "early": 7})
    fam.do(fam.open(chore)[0])
    (entry,) = fam.app.upcoming(7)
    assert (entry["due"], entry["kids"]) == ("2027-01-11", [fam.jack])
    fam.app.hand_over(fam.parent, chore, "2027-01-11", 0, fam.emma)
    assert fam.app.upcoming(7)[0]["kids"] == [fam.emma]
