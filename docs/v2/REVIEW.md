# ChoreControl 1.x: state of the project

Reviewed at commit `27e9f06` (add-on 0.3.3s, integration 0.1.2). The plan that follows from this is in [PLAN.md](PLAN.md).

## Verdict

The concepts are sound. The implementation is not a good base to keep patching, for three reasons:

1. **The Home Assistant half mostly does not work.** Approve, reject, adjust points, reward approval and all events fail. The sensors look at the wrong chores.
2. **The scheduling core produces wrong schedules.** A biweekly chore turns into a daily one. Monthly chores never appear at all.
3. **Each concept is implemented several times, differently.** "Can this kid do this now?" has at least four answers depending on which screen or service asks.

The third reason causes most of the first two. It is why fixes kept creating new bugs.

### How this was checked

Items marked **[ran]** were reproduced: the real add-on was started on a fresh database, and the integration's real API client and coordinator were pointed at it, or the services were run with a simulated clock. Items marked **[read]** come from reading the code. Nothing was tested inside a live Home Assistant instance or against your family's real database.

## 1. Home Assistant integration

| What | Result | Cause |
|---|---|---|
| `approve_chore`, `reject_chore` | Always 403 **[ran]** | Client sends `approver_user_id`; server reads `approver_id`, falls back to the integration's own `system` user, which is not a parent |
| `adjust_points` | Always 403 **[ran]** | Same `system` user problem |
| `approve_reward`, `reject_reward` | Always 404 **[ran]** | Client calls `/api/reward-claims/…`; server has `/api/rewards/claims/…` |
| `unclaim_chore`, kid/parent dashboards, due-today (client methods, not exposed as services) | 415, 404, always empty **[ran]** | Missing body, endpoints that don't exist, wrong response key |
| Chore sensors, buttons, calendar | Show the wrong chores **[ran]** | Server returns 50 rows, *latest due date first*. On 1 Jan, Home Assistant saw only 16–31 March. Emma had 5 chores available and "due today" read 0 |
| Shared and team chores | No claim button, not in any kid's counts **[ran]** | The response omits `assignment_type`, so everything is treated as individual |
| Events and notifications | Never sent **[read]** | `HA_WEBHOOK_URL` is never set by the add-on and there is no setting for it |
| Event contents, if they were sent | "Someone claimed…"; kids never told about approvals **[read]** | Handler reads `username`, `user_id`, `reason`; chore payloads have `claimed_by_name`, `claimed_by`, `rejection_reason` |
| Setup with a wrong API token | Accepted **[ran]** | It is validated against `/health`, which needs no token |
| Add-on offline | Points read 0 instead of "unavailable" **[read]** | Failure returns empty data rather than an update error, which also pollutes history |
| Renaming a kid | Orphans their sensors **[read]** | Entity IDs are built from the username |

Claiming an individual chore or a reward does work. But kids are locked out of the web UI and told to use Home Assistant, so the one route they are given is the broken one. That is presumably why the `claim_only` role and the shared tablet view appeared.

Both test suites passed over all of this because each mocks the other side. The integration tests assert the wrong field name and the non-existent URL as correct.

## 2. Scheduling and chore rules

**Schedules drift.** **[ran]** The nightly job regenerates from *today* instead of from the chore's start date. Each night it adds another series:

| Chore | Correct dates | After 5 nights |
|---|---|---|
| Every 2 weeks from 4 Jan | 4 Jan, 18 Jan, 1 Feb | 4, 5, 6, 7, 8, 9, 18, 19, 20, 21, 22, 23 Jan… (7 became 39) |
| Every 3 days from 4 Jan | 4, 7, 10 Jan | every day (29 became 87) |

Other schedule problems:

- **Monthly never generates.** The form saves `days_of_month`; the generator only understands `days_of_week`. Saving succeeds and zero chores appear. **[ran]**
- **The custom text box misreads its own examples.** **[ran]** "monthly on day 15" becomes every Monday (it finds "mon" in "monthly"). "every 2 weeks on Saturday" loses the Saturday. "on the 1st and 15th" never appears. "every 3 months" also becomes Mondays, and anything unrecognised silently becomes daily.
- "Monthly" from the 31st becomes the 28th permanently after February. **[ran]**
- Unassigned individual chores generate nothing, with no warning. **[read]**

**Rules that are shown but not enforced:**

- **Early and late windows:** a kid claimed a chore due two months out with early claiming set to 0. **[ran]**
- **Whose chore it is:** Jack claimed Emma's own copy. **[ran]**
- **"Requires approval: off":** ignored. The chore waits for approval forever. The chore form doesn't even offer the option. **[ran]**
- **Late points of 0:** the edit form shows it as blank, so the next save restores full points. **[read]**

**Doing chores together** has its own table, statuses, endpoints and screens, and dead-ends:

- Approval requires "closing" claims, and no screen has that button. Unless every assigned kid claims, it can't be approved. **[read]**
- If one of two kids did it, it is marked *missed* the next day and the work is lost. **[ran]**
- Rejecting a team claim is final; the kid can't redo it. **[ran]**
- No events fire (a wrong call raises an error that is swallowed). **[ran]**
- Auto-approval and the approvals badge ignore it. **[read]**

**Rejecting work the next morning loses it.** The chore returns to "assigned", and the hourly job marks it missed because it is past due. The kid never gets to redo it. **[ran]**

There is no undo for an approval, and no skip, pause or vacation mode. Unclaim and reassign exist in the API but on no screen.

## 3. Web UI

Broken:

- **Mobile "More" menu is unusable.** It is confined to the 70px header, so Dashboard, Calendar, Users, History and Settings are unreachable on a phone. The bottom tab bar also renders on top of the header. This is the unsolved item in `Shaun.md`. **[ran]**
- **Calendar kid filter returns a 500.** It filters on a column that doesn't exist. This was the last commit. **[ran]**
- **The whole Chores list returns a 500** if any chore lacks an assignment type, which the API allows. **[ran]**

Hard to use, even when working:

- **Chore creation** is one 2,300px page of 15 always-visible inputs (2,650px on a phone). Late points, grace period, early days and expiry all come *before* you say when or who. It uses system words ("recurrence", "instance", "claiming window"). It never shows the resulting dates, which is how broken schedules went unnoticed. Saving leaves you on a blank form.
- **No overview.** Parents get 11 tabs, and four of them (Dashboard, Today, Extra, Calendar) partly answer "what's happening?". None shows *to do, waiting and done per kid*. Claimed chores simply vanish from Today, and it shows no points balances.
- **Kids with nothing left disappear** from Today instead of getting a "done" moment.
- **Codes instead of words:** `WT(1)`, `+2d`, `Late (1d)`.
- **Calendar** draws every kid's daily chores separately, so real events drown.
- **"Extra"** is a separate page with a copy of the Today code, for what is really one label on a chore.
- Tailwind, fonts and the calendar load from public CDNs, so the UI breaks when the internet is down.

## 4. Security

Acceptable risk depends on your network, but these are worth knowing if 1.x keeps running:

- **Anyone on your LAN is an admin.** Port 8099 is published and the app trusts identity headers from any caller. A request with `X-Remote-User-Name: local-admin` got in with no password. **[ran]**
- **A kid account can approve its own chore** by naming a parent in the request (9,999 points awarded), and can create or permanently delete chores. **[ran]** Kids are blocked from the screens, not the API.
- Default `admin`/`admin` login with no forced change, a hard-coded session key, and the API token written to the log on every start. **[read]**
- The add-on requests the Supervisor `admin` role just to list users. **[read]**

If 1.x stays in use meanwhile, remove the port mapping or firewall it. Note that the integration currently connects through that port.

## 5. Engineering

- **Tests:** add-on 449 pass, 3 fail. Integration 115 pass, 54 fail or error (missing `api_token` in fixtures, plus changes in current Home Assistant). **CI runs no tests**; it only builds the image.
- **No contract between the halves:** six ways to serialise a chore or claim, three response shapes, no shared schema.
- **Duplicated logic:** eligibility and lateness are written separately in the model, Today, Extra and the coordinator. Two `calculate_next_due_date` and two `validate_recurrence_pattern` functions.
- **Two web workers each run the scheduler,** so every job runs twice at once. Auto-approval can race and double-award. **[read]**
- **Two sources of truth for points:** a stored balance and a history, with a nightly job that logs disagreements but doesn't fix them.
- **Platform drift:** Home Assistant now calls add-ons "apps" and retired the old builder, and Supervisor no longer supplies `BUILD_FROM` automatically when there is no `build.yaml` ([docs](https://developers.home-assistant.io/docs/apps/configuration)).

## 6. What to keep

These are the ideas you worked out over time, and 2.0 is built on them:

- Define a chore once; each occurrence has its own life.
- Individual, first-come and together as distinct ways to do a chore.
- Do early, grace period, and reduced points when late.
- "Anytime" and "extra" chores that are available but not due.
- Parent approval with a reason on rejection, and optional auto-approval.
- Rewards with cooldowns, limits and points held while pending.
- Every points change recorded with a reason.
- A shared-tablet mode, and big touch-friendly buttons grouped by kid.

The existing tests are also a useful list of cases, even though the code under them will go.
