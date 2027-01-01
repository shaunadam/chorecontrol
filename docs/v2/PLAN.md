# ChoreControl 2.0 plan

Based on the findings in [REVIEW.md](REVIEW.md). Work happens on a separate branch; 1.x on `main` is untouched until cutover.

## What 2.0 must feel like

1. **A kid** opens it and knows within five seconds: what to do now, what it's worth, how many points they have.
2. **A parent** sees every kid's to do, waiting and done on one screen, and clears approvals with one tap each, including from a phone notification.
3. **Creating a chore** takes under 30 seconds and shows exactly which dates and which kids result, before saving.
4. **Home Assistant and the UI never disagree**, because they use the same code.

## Decisions needed

Defaults are what I'd do. Only D1 and D2 block work; D1 is needed before phase 2, D2 before phase 6.

| # | Question | Default |
|---|---|---|
| D1 | One Home Assistant integration, or keep add-on + integration? | **One integration** (reasons below) |
| D2 | Is 1.x in daily use, with points and history to keep? | Assume yes; build an importer |
| D3 | Together chores: full points each, or split? | Full points each, as today; split as an option |
| D4 | Main device for kids? | Shared tablet first, phone second |
| D5 | Missed chores: lose points? | No, just no points earned |

### D1: why one integration

Today there are two programs with two user lists, joined by a token, a webhook, polling and a published port. Nearly every failure in section 1 of the review lives in that gap.

| | One integration (recommended) | Add-on + integration |
|---|---|---|
| Who is the user? | Home Assistant already knows | Ingress headers, mapping, a second login |
| Updates | Instant, same process | Webhook plus polling |
| Install | One HACS install | Two installs, token, URL |
| Attack surface | No port, no token, no admin role | All of those |
| Exposure to Home Assistant changes | **Higher** | Lower |
| Reuse of current code | Concepts and test cases | Some server code; the UI is rebuilt either way |
| Runs without Home Assistant | No | Possible |

The real cost is the breaking-change row. We contain it by keeping all rules in a plain Python core that imports nothing from Home Assistant, and by testing against the current and beta releases in CI.

Phase 1 is identical under both options, so it can start before you decide.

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
| **Together** | Clean the garage | One or more join in; a parent can approve whoever did it at any time |

### When

One schedule format, one function that turns it into dates.

| Option | Notes |
|---|---|
| **One time** | On a date |
| **Repeats** | Every N days, weeks on chosen weekdays, or months (day 15, last day, first Saturday). Always counted from the start date |
| **After it's done** | N days after last completion, e.g. change the filter |
| **Anytime** | No date. Available again straight away, after N days, or never |

Plus start and end dates, pausing a chore, and a household vacation mode.

### Timing

Every turn has *opens*, *due* and *closes*. Labels are **calculated** from those, never stored:

`Coming up → Can do early → Due today → Overdue → Missed`

The only stored states are **open, waiting, approved, skipped, missed**. Rules:

- Work that has been submitted can never become missed.
- A redo always gives at least until the end of the next day, and is not counted late if the first attempt was on time.
- "No approval needed" approves immediately.
- Only turns that are open or have been acted on are stored. Future dates are calculated, so editing a chore never leaves stale ones behind.

### Data

| Table | Holds |
|---|---|
| `member` | Name, colour, avatar, role (parent or kid), linked Home Assistant user, notify target |
| `chore`, `chore_member` | Definition, schedule, who, points, late rule, approval rule, bonus flag |
| `turn` | Chore, period, opens/due/closes, state. Unique per chore + period + kid slot, so duplicates are impossible |
| `participation` | Who did it, when, late or not, outcome, note. One row per kid, for **all four** options |
| `reward`, `redemption` | As today |
| `ledger` | Every points change, append-only. The balance is its sum; undo adds a reversing entry |

A shared tablet is a *device setting* ("this login is the family tablet"), not a fake person. That removes the `claim_only`, `system` and `unmapped` roles.

## Architecture

```
custom_components/chorecontrol/
├── core/            Plain Python, no Home Assistant imports
│   ├── schedule.py    schedule → dates
│   ├── rules.py       who may do what, when; points
│   ├── service.py     every action (done, approve, redo, skip, undo, redeem…)
│   ├── views.py       today board, kid view, upcoming
│   └── store.py       SQLite + numbered migrations
├── api.py           WebSocket commands for the UI
├── services.py      Home Assistant actions   ┐ thin: check identity,
├── notify.py        Actionable notifications ┘ call core.service
├── entities…        sensor, todo, calendar, event
└── frontend/        Panel and dashboard card (TypeScript + Lit, bundled)
```

Three rules keep this from drifting again:

1. Screens, actions, entities and jobs all call `core.service` and `core.views`. None decide rules themselves.
2. The acting person comes from the signed-in Home Assistant user, never from the request. Only parents and family-tablet logins may act for someone else, and tablets can't approve.
3. The clock is passed in, so any date or time zone can be tested.

The database sits in the Home Assistant config folder, so normal backups include it.

### Home Assistant surface

- **Per kid:** points, due today, overdue, waiting. IDs are permanent and survive renames.
- **To-do list per kid:** the built-in to-do card, voice and automations work without extra cards. Ticking an item means Done.
- **Household:** waiting for approval (chores and rewards), one calendar.
- **Actions:** done, approve, redo, skip, undo, redeem, adjust points. They take a kid and a chore by name, not database numbers.
- **Notifications:** built in, with Approve and Redo buttons, daily reminder and overdue nudge, set per person.
- **Dropped:** one button entity per chore. They constantly appear and disappear, clutter the registry, and need a third-party card.

## Screens

Parents go from 11 tabs to 4: **Today, Chores, Rewards, Family**. Kids and tablets see Today and Rewards.

**Today (parent)**

```
Waiting for you (2)
  Emma · Dishes · 10 pts            [Redo] [✓ Approve]
  Jack · Ice cream · −20 pts        [Decline] [✓ Approve]

Emma  120 pts   3 of 5 done     Jack  45 pts   All done 🎉
  ! Trash       overdue 1 day     ✓ Make bed
  ○ Homework    today             ✓ Dishes
  ◷ Dishes      waiting
  ✓ Make bed
                                  Up for grabs
Coming up   Tomorrow 4 · Sat 2      Clean garage  20 pts  together
```

**Kid view:** points and the next reward at the top, then *Do now*, *Can do early*, *Bonus*, *Done today*. One large Done button per chore, with Undo right after.

**Create a chore**

```
What    [ Take out the trash        ]  🗑   Worth [ 5 ] pts
Who     ( Each ) ( Anyone ) (•Take turns ) ( Together )
        [✓ Emma] [✓ Jack]
When    ( One time ) (•Repeats ) ( After done ) ( Anytime )
        Every [1] week on  M T W [T] F S S

  Next:  Thu 7 Jan Emma · Thu 14 Jan Jack · Thu 21 Jan Emma

▸ More options   can do early: same day · late: 1 day, half points ·
                 approval: parent
                                                     [ Save ]
```

*More options* always shows its current values in plain words while closed. Common chores can start from a template. The preview uses the same function as the real schedule, so it can't be wrong in a different way.

## Phases

Each ends with something you can check. Don't start the next until it passes.

### Phase 0: agree the experience (small)
- Clickable prototype of Today (parent, kid, tablet) and Create a chore, using realistic data from your family.
- **Done when:** you and at least one kid have tried it and the words make sense. D1 is decided.

### Phase 1: the core (medium)
- `schedule`, `rules`, `service`, `views`, `store`, in plain Python.
- Tests in CI from the first commit: every bug in the review becomes a test, plus a simulation that runs a household day by day for a year across daylight saving, month ends and a leap day.
- **Done when:** the simulation has no duplicate, missing or drifting turns; every ledger balances; running any job twice changes nothing.

### Phase 2: into Home Assistant (medium)
- Setup by UI, linking people to Home Assistant users, WebSocket API, actions, entities, daily rollover, catch-up after downtime.
- Tests use a real in-process Home Assistant, with no mocked halves. CI covers the current and beta releases.
- **Done when:** the whole cycle (create, done, approve, redeem) works from Developer Tools, and a kid login is refused every parent action.

### Phase 3: daily use (large)
- Today for parent, kid and tablet; approvals; undo. Live updates, everything bundled locally.
- Browser tests at phone, tablet and desktop sizes, inside Home Assistant.
- **Done when:** one real week can be run from a tablet and a phone with seeded chores.

### Phase 4: setting things up (medium)
- Create/edit with live preview, templates, chore list, pause, vacation, skip and reassign.
- Rewards and Family screens, points history, calendar.
- **Done when:** all your real chores can be entered, each in under 30 seconds.

### Phase 5: beyond the panel (small)
- Notifications with buttons, dashboard card, example automations.
- **Done when:** a parent can approve from a locked phone.

### Phase 6: switch over (medium)
- A 1.x export and a 2.0 importer with a dry-run report: people, chores, rewards, balances, history. Schedules are converted from their definitions; the duplicated instances are not carried over. Anything ambiguous is listed for you to fix.
- Run on a copy of your real data, then side by side for two weeks.
- Replace the README and guides, delete the 1.x code, release 2.0 through HACS.
- **Done when:** balances match 1.x exactly and the add-on can be uninstalled.

If D1 goes the other way, phase 1 is unchanged. Phase 2 becomes a rebuilt server plus a client generated from one shared API schema, tested together, and its size becomes large.

## Not in 2.0

Streaks, badges, leaderboards, photo proof, allowance payouts, shared reward pools, and "I'll do it" reservations. The ledger and participation tables leave room for all of them. They wait until the basics have been solid for a month.

## Risks

| Risk | Response |
|---|---|
| Rebuild stalls like 1.x did | Small phases with a usable check at the end; phase 3 is the first point it can replace the daily view |
| Home Assistant breaks something | Isolated core, beta testing in CI |
| Import gets points wrong | Dry run, exact balance check, 1.x left installed until confirmed |
| Kids don't like it | They try the prototype in phase 0, before anything is built |
