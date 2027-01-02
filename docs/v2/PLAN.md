# ChoreControl 2.0 plan

Based on the findings in [REVIEW.md](REVIEW.md). Work happens on a separate branch. 1.x isn't in use, so nothing is done to preserve it: 2.0 replaces it on the live Home Assistant as soon as that's useful.

## What 2.0 must feel like

1. **A kid** walks up to the wall screen and knows within five seconds: what to do now, what it's worth, how many points they have. No login, no typing.
2. **A parent** sees every kid's to do, waiting and done on their phone, and clears approvals with one tap each, including from a notification.
3. **Creating a chore** takes under 30 seconds on a phone and shows exactly which dates and which kids result, before saving.
4. **Home Assistant and the UI never disagree**, because they use the same code.

## Carrot, not stick

ChoreControl rewards what gets done. It never punishes what doesn't.

- **Points only go down when a kid spends them** (or a parent corrects a mistake). Missed, late and redone chores never cost anything.
- **Late still earns full points** for as long as the chore is open. There is no reduced late rate.
- **Together pays everyone in full.** Helping is never worth less than working alone.
- **Kids see what's possible, not what went wrong.** The wall says "from yesterday, still worth 5", not "overdue". A missed chore simply leaves the wall; only parents see that it slipped.
- **A redo is "almost there"**, with the parent's note and the full points still on offer.
- **Good work gets noticed.** Finishing fills a star, kids pick a reward to save for, and a parent can add a thank-you that appears on the wall when approving.

## How it's used

| Who | Where | Needs |
|---|---|---|
| Kids | 14" wall monitor on a Raspberry Pi, wireless mouse, one shared non-admin Home Assistant login | See and act for every kid; no parent actions |
| Parents | Mostly phone, sometimes a laptop | Approvals, creating and editing chores, rewards, points |

Today the web app is shown on the wall through a webpage dashboard. 1.x isn't in daily use, so there is no live data to migrate.

## Decisions

| # | Question | Answer |
|---|---|---|
| D1 | One Home Assistant integration, or add-on + integration? | **One integration.** Agreed; can still change until phase 2 |
| D2 | Is there 1.x data to keep? | **Settled:** only current point totals, entered by hand as starting balances. No importer |
| D3 | Together chores: full points each, or split? | **Settled:** full points each. No split option |
| D4 | Main devices? | **Settled:** wall screen for kids, phone for parents |
| D5 | Missed chores: lose points? | **Settled:** no. No penalties of any kind |

### D1: one integration, or add-on + integration

Today there are two programs with two user lists, joined by a token, a webhook, polling and a published port. Nearly every failure in section 1 of the review lives in that gap.

| | One integration (chosen) | Add-on + integration |
|---|---|---|
| Who is the user? | **Home Assistant already knows** | Ingress headers, mapping, a second login |
| Updates on the wall | **Instant, same process** | Webhook plus polling |
| Install | **One HACS install** | Two installs, token, URL |
| Attack surface | **No port, no token** | Both |
| Storage | Own SQLite file | Own SQLite file: no real difference |
| Home Assistant changes its internals | More exposed | **Less exposed** |
| A serious bug | Could slow or disturb Home Assistant | **Contained in its own process** |
| Installing an update | Restart Home Assistant | **Restart only the add-on** |
| Restoring only chore data | Needs our own export | **Restore just the add-on** |
| Runs without Home Assistant | No | **Possible** |

The add-on's advantages are about isolation. They are real, but each has an answer: a plain Python core that doesn't depend on Home Assistant, database work kept off Home Assistant's main loop, CI against current and beta releases, and a chore-data export. The add-on's costs have no equivalent answer, because keeping two programs in agreement is permanent work.

**Switch to the add-on if** chores must work while Home Assistant is down, or people without a Home Assistant login need access.

### Where the data lives

Not in Home Assistant's own database. That one (the recorder) holds sensor history, is purged on a schedule and isn't meant for application data. Storing chores there would be difficult, and we don't.

ChoreControl keeps its own SQLite file, `chorecontrol.db`, in the Home Assistant config folder. It uses ordinary tables and our own migrations, much as the add-on does now. What needs care:

- **Backups.** Home Assistant includes config-folder files in its backups, but copying a database during a write can corrupt the copy. Home Assistant gives integrations [hooks to pause before a backup and resume after](https://contributors.home-assistant.io/core/integrations/backup/); its own recorder uses them. We do the same, flushing pending writes first.
- **Speed.** Reads and writes run in a worker thread, never on Home Assistant's main loop. The data is tiny: thousands of rows a year.
- **Upgrades.** The file is copied before every migration. A failed migration restores the copy and reports an error.
- **Restores.** Restoring a Home Assistant backup also rewinds chores. An export/import of chore data alone covers the case where you want only one of them.
- **Uninstalling.** Removing the integration leaves the file unless you choose to delete it.

**Build or adopt?** [ChoreOps](https://community.home-assistant.io/t/choreops-level-up-your-household-tasks/995326) (successor to KidsChores) and [TaskMate](https://community.home-assistant.io/t/taskmate-family-chore-rewards-integration-now-in-hacs-default/1023281) are active projects in the same space. I haven't evaluated them hands-on. An hour trying one is worthwhile before phase 2, either to reassure you or to borrow ideas.

## The model

### Words

Used the same way in the UI, code and Home Assistant.

| 2.0 | Replaces | Meaning |
|---|---|---|
| **Chore** | Chore | The definition |
| **Turn** | Instance | One occurrence of a chore to be done |
| **Done** | Claim | A kid says they finished |
| **Redo** | Reject | A parent sends it back, with a note |
| **Bonus** | Extra | Optional, never overdue |

### Who does it

One choice of four. All four use the same tables and the same done/approve/redo path.

| Option | Example | Behaviour |
|---|---|---|
| **Each** | Make your bed | Every chosen kid has their own turn |
| **Anyone** | Empty the dishwasher | First to do it gets it |
| **Take turns** | Take out the trash | Rotates; shows whose turn it is and who's next |
| **Together** | Clean the garage | One or more join in and each earns full points; a parent can approve whoever did it at any time |

### When

One schedule format, one function that turns it into dates.

| Option | Notes |
|---|---|
| **One time** | On a date |
| **Repeats** | Every N days, weeks on chosen weekdays, or months (day 15, last day, first Saturday). Always counted from the first matching date, so "every 2 weeks on Friday" never skips the first Friday |
| **After it's done** | N days after last completion, e.g. change the filter |
| **Anytime** | No date. Available again straight away, after N days, or never |

Plus start and end dates, pausing a chore, and a household vacation mode.

### Timing

Every turn has *opens*, *due* and *closes*. Labels are **calculated** from those, never stored:

`Coming up → Can do early → Due today → Overdue → Missed`

Those are the parent's words. Kids see *Can do early*, *To do* and *From yesterday*, and never *Overdue* or *Missed*.

The only stored states are **open, waiting, approved, skipped, missed**. Rules:

- Work that has been submitted can never become missed.
- A redo always gives at least until the end of the next day, for full points.
- "No approval needed" approves immediately.
- Only turns someone has acted on, or that were missed, are stored. Everything still to do is calculated from the schedule each time, so editing a chore never leaves stale ones behind and nothing depends on a midnight job.
- A repeat closes before the next one is due, so the same chore is never on the list twice.
- Days off (a paused chore or a family holiday) drop repeats, move one-time chores to the first day back, and don't use up the days a chore stays open.
- Points can never go below zero. Undoing something whose points have been spent is refused until the reward is returned.

### Data

| Table | Holds |
|---|---|
| `member` | Name, colour, avatar, role (parent or kid), linked Home Assistant user, notify target |
| `chore`, `chore_member` | Definition, schedule, who, points, how long it stays open, approval rule, bonus flag |
| `pause` | Days off, for one chore or the whole family |
| `turn` | Chore, period, due/closes, state, who it was for. Unique per chore + period + kid slot, so duplicates are impossible |
| `participation` | Who did it, when, late or not, outcome, redo note, thank-you. One row per kid, for **all four** options |
| `reward`, `redemption` | As today |
| `action` | Who did what and when, with the rows as they were before, which is what makes undo work |
| `ledger` | Every points change, append-only, beginning with an optional starting balance. The balance is its sum; undo adds a reversing entry |

The wall is a setting on a Home Assistant login ("this login is a family screen"), not a fake person. That removes the `claim_only`, `system` and `unmapped` roles.

## Architecture

```
custom_components/chorecontrol/
├── core/            Plain Python, no Home Assistant imports
│   ├── schedule.py    schedule → dates
│   ├── rules.py       who may do what, when; points
│   ├── service.py     every action (done, approve, redo, skip, undo, redeem…)
│   ├── views.py       today board, kid view, upcoming
│   └── store.py       SQLite + numbered migrations, export/import
├── api.py           WebSocket commands for the UI
├── services.py      Home Assistant actions   ┐ thin: check identity,
├── phones.py        Actionable notifications ┘ call core.service
├── backup.py        Pause and flush around backups
├── entities…        sensor, todo, calendar, event
└── frontend/        Panel and dashboard card (TypeScript + Lit, bundled)
```

Three rules keep this from drifting again:

1. Screens, actions, entities and jobs all call `core.service` and `core.views`. None decide rules themselves.
2. The acting person comes from the signed-in Home Assistant user, never from the request. Only parents and family-screen logins may act for someone else. Family screens can't approve, edit chores or adjust points; the server refuses, rather than just hiding the buttons.
3. The clock is passed in, so any date or time zone can be tested.

A parent is whoever you mark as one in ChoreControl. They don't need to be a Home Assistant administrator.

**Accepted limit:** the wall can't tell which kid is holding the mouse, so one could mark a sibling's chore done. Every action records that it came from the wall, Undo is right there, and parent approval catches the rest. A per-kid PIN could be added later.

### Home Assistant surface

- **Per kid:** points, due today, overdue, waiting. IDs are permanent and survive renames.
- **To-do list per kid:** the built-in to-do card, voice and automations work without extra cards. Ticking an item means Done.
- **Household:** waiting for approval (chores and rewards), one calendar.
- **Actions:** done, approve, redo, skip, undo, redeem, adjust points. They take a kid and a chore by name, not database numbers.
- **Notifications:** built in, with Approve and Redo buttons, daily reminder, and good news for kids (approved, thank-you, reward within reach). Set per person. Overdue summaries go to parents only.
- **Dropped:** one button entity per chore. They constantly appear and disappear, clutter the registry, and need a third-party card.

## Screens

Parents go from 11 tabs to 4: **Today, Chores, Rewards, Family**. The wall sees Today and Rewards.

The webpage dashboard goes away. ChoreControl becomes its own page inside Home Assistant, using whichever login is already there, so there is no embedded site or second sign-in.

**Wall (kids)**

```
Thursday 7 January                                          [Today] [Rewards]

EMMA            120 pts      JACK             45 pts      UP FOR GRABS
Ice cream at 150             Movie night at 50
────────────────────────     ────────────────────────     ─────────────────────
! Trash      5   [ Done ]    ○ Homework  10  [ Done ]     Dishwasher   5
  from yesterday             ○ Feed cat   5  [ Done ]       [Emma] [Jack]
○ Homework  10   [ Done ]                                 Clean garage 20 each
Can do early                 Can do early                   together
  Laundry 10 · Sat           Nothing                        [Emma] [Jack]
✓ Make bed   ◷ Dishes        ✓ Make bed
```

- One column per kid, everything visible without opening anything. Shared chores are claimed by clicking a name.
- **Mouse first, touch still works:** large targets, nothing that needs hover, drag, a keyboard or a right click. The pointer never has to travel far to confirm.
- **Readable from across the room:** large text, strong contrast, colour never the only signal.
- **Light enough for a Pi:** no blur, no heavy animation, everything served locally. Checked on the real device.
- **Always on:** rolls over at midnight by itself, reconnects after a Home Assistant restart or Wi-Fi drop, and clearly says when it's offline.

**Today (parent)**, one column on a phone, this layout on a laptop

```
✓ Chores to check (2)                         [Approve all chores]
  Emma · Dishes · 10 pts                       [Redo] [Approve]
  Jack · Reading · 5 pts                       [Redo] [Approve]
🎁 Rewards to OK (2)                          [Approve all rewards]
  Emma · Stay up 30 min · spends 40, 120 left  [Not now] [Approve]
  Jack · Ice cream · spends 50, 5 left         [Not now] [Approve]

Emma  120 pts   3 of 5 done     Jack  45 pts   All done 🎉
  ! Trash       overdue 1 day     ✓ Make bed
  ○ Homework    today             ✓ Dishes
  ◷ Dishes      waiting
  ✓ Make bed
                                  Up for grabs
Coming up   Tomorrow 4 · Sat 2      Clean garage  20 pts  together
```

Chores and rewards are separate groups with their own colour, icon and approve-all, because one gives points and the other spends them. Neither approve-all touches the other group.

Undo appears right after every action, on the wall and for parents. A kid who signs in on their own phone gets their column of the wall; it isn't a separate design in 2.0.

**Create a chore**, designed for a phone first

```
What    [ Take out the trash        ]  🗑   Worth [ 5 ] pts
Who     ( Each ) ( Anyone ) (•Take turns ) ( Together )
        [✓ Emma] [✓ Jack]
When    ( One time ) (•Repeats ) ( After done ) ( Anytime )
        Every [1] week on  M T W [T] F S S

  Next:  Thu 7 Jan Emma · Thu 14 Jan Jack · Thu 21 Jan Emma

▸ More options   can do early: same day · stays open: 1 day after ·
                 approval: parent
                                                     [ Save ]
```

*More options* always shows its current values in plain words while closed. Common chores can start from a template. The preview uses the same function as the real schedule, so it can't be wrong in a different way.

## Phases

Each ends with something you can check. Don't start the next until it passes.

### Phase 0: agree the experience (small)
- Clickable prototype of the wall, Today (parent phone) and Create a chore, using realistic sample data. Open it on the actual wall monitor and your phone.
- **Done when:** a kid has used it on the wall with the mouse, you've used it on your phone, and the words make sense.
- Built: [prototype/](prototype/). Waiting for your family to try it.

### Phase 1: the core (medium)
- `schedule`, `rules`, `service`, `views`, `store`, in plain Python.
- Tests in CI from the first commit: every bug in the review becomes a test, plus a simulation that runs a household day by day for a year across daylight saving, month ends and a leap day.
- **Done when:** the simulation has no duplicate, missing or drifting turns; every ledger balances; running any job twice changes nothing.
- Built: `custom_components/chorecontrol/core/`, tested in `tests_core/`.

### Phase 2: into Home Assistant (medium) (built)
- Setup by UI, linking people to Home Assistant users, WebSocket API, actions, entities, daily rollover, catch-up after downtime, backup hooks.
- Tests start a real Home Assistant in-process, with its web server, logins and backup. CI covers the oldest supported (2026.10), current and beta releases.
- The 1.x integration is gone from this branch. [TRYING.md](TRYING.md) explains how to install this one.
- Actions run by a person are limited to what that person may do. Actions run by an automation count as Home Assistant itself, with full rights.
- **Done when:** the whole cycle (create, done, approve, redeem) works from Developer Tools, the wall login is refused every parent action, and a backup taken mid-use restores cleanly.

### Phase 3: daily use (large) (built, real week still to run)
- The wall, Today for parents, approvals, undo. Live updates, everything bundled locally.
- Browser tests at wall, phone and laptop sizes, inside Home Assistant.
- **Done when:** one real week has run on the wall and a phone with seeded chores, without touching the Pi.

### Phase 4: setting things up (medium) (built)
- Create/edit with live preview, templates, chore list, pause, vacation, skip and reassign.
- Rewards and Family screens, starting balances, points history. Home Assistant's own calendar shows what's due beyond the next week.
- **Done when:** all your real chores can be entered from a phone, each in under 30 seconds.

### Phase 5: beyond the panel (small) (built)
- Notifications with buttons, dashboard card, example automations.
- **Done when:** a parent can approve from a locked phone.

### Phase 6: switch over (small)
- Enter current point totals as starting balances and point the wall at the new page.
- Replace the README and guides, delete the 1.x code, release 2.0 through HACS.
- **Done when:** the family has used only 2.0 for two weeks and the add-on is uninstalled.

If D1 changes, phase 1 is unchanged. Phase 2 becomes a rebuilt server plus a client generated from one shared API schema, tested together, and its size becomes large.

## Not in 2.0

Streaks (a broken one feels like a penalty), an on-time bonus, badges, leaderboards, photo proof, allowance payouts, shared reward pools, and "I'll do it" reservations. The ledger and participation tables leave room for all of them. They wait until the basics have been solid for a month.

## Risks

| Risk | Response |
|---|---|
| Rebuild stalls like 1.x did | Small phases with a usable check at the end; phase 3 is the first point it can replace the daily view |
| Home Assistant breaks something | Isolated core, beta testing in CI |
| A bug affects Home Assistant itself | Database work off the main loop; errors contained and reported; rules live in the isolated core |
| The Pi is too slow | Prototype tested on it in phase 0, before the UI is built |
| Kids don't like it | They try the prototype in phase 0, before anything is built |
