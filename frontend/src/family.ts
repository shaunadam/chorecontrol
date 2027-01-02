// The people, their points and logins, the shared screens, and days off.

import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { choose, go, inRange, number, page, text } from "./forms";
import { shared } from "./styles";
import type { Act, Board, Entry, Household, Me, Member, Read } from "./types";
import { COLORS, colorOf, points, show } from "./words";

const REASONS = ["Extra help", "Great attitude", "Correction"];

/** What's open under someone's name. */
type Panel = "edit" | "points" | "history";

@customElement("chorecontrol-family")
export class Family extends LitElement {
  @property({ attribute: false }) board!: Board;
  @property({ attribute: false }) house!: Household;
  @property({ attribute: false }) me!: Me;
  @property({ attribute: false }) act!: Act;
  @property({ attribute: false }) read!: Read;
  @property({ attribute: false }) busy!: ReadonlySet<string>;
  @state() private open: { id: number; panel: Panel } | null = null;
  @state() private adding: "kid" | "parent" | null = null;
  @state() private draft = { name: "", login: null as string | null, color: null as string | null };
  @state() private amount = 5;
  @state() private reason = "";
  @state() private entries: Entry[] = [];
  @state() private more = false;
  @state() private sure = false;
  @state() private off = { first: "", last: "" };
  private seen = "";

  /** Keep an open history current when points change. */
  updated(changed: Map<string, unknown>): void {
    if (!this.open || this.open.panel !== "history") this.seen = "";
    else if (changed.has("open") || changed.has("board")) {
      const total = this.house.members.find((m) => m.id === this.open!.id)?.points;
      const now = this.board.kids.find((k) => k.id === this.open!.id)?.points ?? total;
      const key = `${this.open.id}/${now}`;
      if (key !== this.seen) {
        this.seen = key;
        void this.load(this.open.id);
      }
    }
  }

  private async load(kid: number, before?: number): Promise<void> {
    try {
      const page = await this.read<{ entries: Entry[]; more: boolean }>("history", {
        kid,
        ...(before ? { before } : {}),
      });
      if (this.open?.id !== kid) return;
      this.entries = before ? [...this.entries, ...page.entries] : page.entries;
      this.more = page.more;
    } catch {
      this.seen = ""; // the next change tries again
    }
  }

  private toggle(member: Member, panel: Panel): void {
    const same = this.open?.id === member.id && this.open.panel === panel;
    this.adding = null;
    this.sure = false;
    this.entries = [];
    this.more = false;
    this.amount = 5;
    this.reason = "";
    this.draft = { name: member.name, login: member.ha_user_id, color: member.color };
    this.open = same ? null : { id: member.id, panel };
  }

  private add(role: "kid" | "parent"): void {
    this.open = null;
    this.amount = 0;
    this.draft = { name: "", login: null, color: null };
    this.adding = this.adding === role ? null : role;
  }

  render() {
    const people = this.house.members.filter((m) => !m.archived);
    const kids = people.filter((m) => m.role === "kid");
    const parents = people.filter((m) => m.role === "parent");
    return html`<div class="page">
      <section>
        <div class="title">
          <h2>Kids</h2>
          <button class="solid" @click=${() => this.add("kid")}>Add a kid</button>
        </div>
        ${this.adding === "kid" ? this.newMember("kid") : nothing}
        ${kids.map((kid) => this.kid(kid))}
        ${kids.length ? nothing : html`<p class="empty">Nobody yet.</p>`}
      </section>
      <section>
        <div class="title">
          <h2>Parents</h2>
          <button @click=${() => this.add("parent")}>Add a parent</button>
        </div>
        ${this.adding === "parent" ? this.newMember("parent") : nothing}
        ${parents.map(
          (parent) =>
            html`<div class="row">
                <p>
                  <strong>${parent.name}</strong>${parent.id === this.me.member_id ? " (you)" : ""}
                  <small>${this.signsIn(parent)}</small>
                </p>
                <button
                  aria-label="Edit ${parent.name}"
                  aria-expanded=${this.open?.id === parent.id}
                  @click=${() => this.toggle(parent, "edit")}
                >
                  Edit
                </button>
              </div>
              ${this.open?.id === parent.id ? this.edit(parent) : nothing}`,
        )}
      </section>
      ${this.notifications(people)} ${this.daysOff()} ${this.screens()}
    </div>`;
  }

  private signsIn(member: Member): string {
    const login = this.house.logins.find((l) => l.id === member.ha_user_id);
    return login ? `Signs in as ${login.name ?? "someone"}` : "No login of their own";
  }

  private kid(kid: Member) {
    const now = this.board.kids.find((k) => k.id === kid.id);
    const panel = this.open?.id === kid.id ? this.open.panel : null;
    const button = (to: Panel, label: string) =>
      html`<button
        aria-label="${label}: ${kid.name}"
        aria-expanded=${panel === to}
        @click=${() => this.toggle(kid, to)}
      >
        ${label}
      </button>`;
    return html`<div class="kid ${now ? colorOf(this.board, now) : ""}">
      <div class="row">
        <p>
          <strong>${kid.name}</strong> ${points(now?.points ?? kid.points)}
          <small>${this.signsIn(kid)}</small>
        </p>
        <div class="btns">
          ${button("points", "Points")} ${button("history", "History")} ${button("edit", "Edit")}
        </div>
      </div>
      ${panel === "points" ? this.adjust(kid) : nothing}
      ${panel === "history" ? this.history() : nothing}
      ${panel === "edit" ? this.edit(kid) : nothing}
    </div>`;
  }

  private adjust(kid: Member) {
    const give = (sign: 1 | -1) => {
      const delta = sign * this.amount;
      void this.act(
        "adjust",
        { kid: kid.id, delta, reason: this.reason.trim() },
        sign > 0
          ? `${points(this.amount)} for ${kid.name}`
          : `${points(this.amount)} taken off ${kid.name}'s total`,
      ).then((ok) => ok && (this.open = null));
    };
    const ready = inRange(this.amount, 1, 9999) && !!this.reason.trim();
    return html`<div class="box">
      <div class="btns">
        ${REASONS.map(
          (reason) =>
            html`<button
              aria-pressed=${this.reason === reason}
              @click=${() => (this.reason = reason)}
            >
              ${reason}
            </button>`,
        )}
      </div>
      <div class="line">
        ${number("How many points", this.amount, (n) => (this.amount = n), 1, 9999)} points for
        <input
          aria-label="Reason"
          maxlength="100"
          placeholder="What for?"
          .value=${this.reason}
          @input=${(e: Event) => (this.reason = text(e))}
        />
      </div>
      <div class="line">
        <button
          class="solid"
          ?disabled=${!ready || this.busy.has("adjust")}
          @click=${() => give(1)}
        >
          Add
        </button>
        <button ?disabled=${!ready || this.busy.has("adjust")} @click=${() => give(-1)}>
          Take off
        </button>
        ${ready ? nothing : html`<small>Choose how many and what for.</small>`}
      </div>
    </div>`;
  }

  private history() {
    const words = (e: Entry) =>
      e.kind === "start"
        ? "Starting points"
        : e.kind === "refund"
          ? `${e.name ?? "A reward"}, given back`
          : (e.name ?? (e.kind === "chore" ? "A chore" : "A reward"));
    return html`<div class="box">
      ${
        this.entries.length
          ? html`<ul aria-label="Points history">
              ${this.entries.map(
                (e) =>
                  html`<li>
                    <span
                      >${words(e)}
                      <small
                        >${show(e.day, { weekday: "short", day: "numeric", month: "short" })}</small
                      ></span
                    >
                    <span
                      ><strong>${e.delta > 0 ? "+" : "−"}${Math.abs(e.delta)}</strong> =
                      ${e.total}</span
                    >
                  </li>`,
              )}
            </ul>`
          : html`<p>No points yet.</p>`
      }
      ${
        this.more
          ? html`<button @click=${() => this.load(this.open!.id, this.entries.at(-1)!.id)}>
              Older
            </button>`
          : nothing
      }
    </div>`;
  }

  /** Logins nobody else has, and that aren't a shared screen. */
  private login(member: Member | null) {
    const taken = new Set([
      ...this.house.members
        .filter((m) => !m.archived && m.id !== member?.id)
        .map((m) => m.ha_user_id),
      ...this.house.screens,
    ]);
    const free = this.house.logins.filter((login) => !taken.has(login.id));
    return html`<div class="line">
      Signs in to Home Assistant as
      ${choose<string | null>(
        "Login",
        this.draft.login,
        [[null, "nobody"], ...free.map((l) => [l.id, l.name ?? "(no name)"] as [string, string])],
        (login) => (this.draft = { ...this.draft, login }),
        () => "a login that's gone",
      )}
    </div>`;
  }

  private name() {
    return html`<div class="line">
      <label for="name">Name</label>
      <input
        id="name"
        maxlength="60"
        autocomplete="off"
        .value=${this.draft.name}
        @input=${(e: Event) => (this.draft = { ...this.draft, name: text(e) })}
      />
    </div>`;
  }

  private colors() {
    const swatch = (color: string | null, label: string) =>
      html`<button
        class="swatch ${color ?? ""}"
        aria-label=${label}
        aria-pressed=${this.draft.color === color}
        @click=${() => (this.draft = { ...this.draft, color })}
      >
        ${color ? (this.draft.color === color ? "✓" : "") : "Automatic"}
      </button>`;
    return html`<div class="line" role="group" aria-label="Colour">
      Colour ${swatch(null, "Automatic")} ${COLORS.map((color) => swatch(color, color))}
    </div>`;
  }

  private edit(member: Member) {
    const mine = member.id === this.me.member_id;
    const save = () =>
      this.act(
        "save_member",
        {
          member_id: member.id,
          name: this.draft.name.trim(),
          ...(mine ? {} : { ha_user_id: this.draft.login }),
          ...(member.role === "kid" ? { color: this.draft.color } : {}),
        },
        `${this.draft.name.trim()} saved`,
      ).then((ok) => ok && (this.open = null));
    const remove = () =>
      this.act(
        "archive_member",
        { member_id: member.id },
        `${member.name} removed. Their history is kept`,
      ).then((ok) => ok && (this.open = null));
    return html`<div class="box">
      ${this.name()} ${member.role === "kid" ? this.colors() : nothing}
      ${
        mine
          ? html`<p class="line"><small>Another parent can change which login is yours.</small></p>`
          : this.login(member)
      }
      <div class="line">
        <button
          class="solid"
          ?disabled=${!this.draft.name.trim() || this.busy.has("save_member")}
          @click=${save}
        >
          Save
        </button>
        ${
          mine
            ? nothing
            : this.sure
              ? html`<span>Remove ${member.name}? This can't be undone.</span>
                  <button @click=${remove}>Yes, remove</button>
                  <button @click=${() => (this.sure = false)}>Keep</button>`
              : html`<button class="plain" @click=${() => (this.sure = true)}>
                  Remove from the family
                </button>`
        }
      </div>
    </div>`;
  }

  private newMember(role: "kid" | "parent") {
    const fine =
      !!this.draft.name.trim() && (role === "parent" || inRange(this.amount, 0, 999_999));
    const save = () =>
      this.act(
        "save_member",
        {
          name: this.draft.name.trim(),
          role,
          ha_user_id: this.draft.login,
          ...(role === "kid" ? { color: this.draft.color, points: this.amount } : {}),
        },
        `${this.draft.name.trim()} added`,
      ).then((ok) => ok && (this.adding = null));
    return html`<div class="box">
      ${this.name()} ${role === "kid" ? this.colors() : nothing}
      ${
        role === "kid"
          ? html`<div class="line">
              Starts with
              ${number("Starting points", this.amount, (n) => (this.amount = n), 0, 999_999)} points
            </div>`
          : nothing
      }
      ${this.login(null)}
      <div class="line">
        <button class="solid" ?disabled=${!fine || this.busy.has("save_member")} @click=${save}>
          Add
        </button>
        <button @click=${() => (this.adding = null)}>Cancel</button>
      </div>
      ${
        role === "kid"
          ? html`<p class="line"><small>Then add them to their chores, under Chores.</small></p>`
          : nothing
      }
    </div>`;
  }

  private daysOff() {
    const today = this.board.today;
    const ahead = this.house.holidays.filter((h) => h.last >= today);
    const date = (day: string) => show(day, { weekday: "short", day: "numeric", month: "short" });
    const { first, last } = this.off;
    const add = () =>
      this.act("add_holiday", { first, last: last || first }, "Enjoy your time off!", {
        offer: [
          {
            label: "Undo",
            run: (id) => void this.act("end_holiday", { holiday_id: id }, "Undone"),
          },
        ],
      }).then((ok) => ok && (this.off = { first: "", last: "" }));
    return html`<section aria-labelledby="off">
      <div class="title"><h2 id="off">Days off</h2></div>
      <p>
        For a vacation or a visit to grandma. Repeating chores stop for everyone, nothing counts as
        missed, and one-time chores wait until you're back.
      </p>
      ${ahead.map(
        (h) =>
          html`<div class="row">
            <p>
              <strong
                >${h.first === h.last ? date(h.first) : `${date(h.first)} to ${date(h.last)}`}</strong
              >
              ${h.first <= today ? "(now)" : ""}
            </p>
            <button
              @click=${() =>
                this.act(
                  "end_holiday",
                  { holiday_id: h.id },
                  h.first <= today ? "Welcome back! Chores are on again" : "Days off cancelled",
                )}
            >
              ${h.first <= today ? "End now" : "Cancel"}
            </button>
          </div>`,
      )}
      <div class="line">
        <label
          >First day
          <input
            type="date"
            min=${today}
            .value=${first}
            @change=${(e: Event) => (this.off = { ...this.off, first: text(e) })}
        /></label>
        <label
          >Last day
          <input
            type="date"
            min=${first || today}
            .value=${last}
            @change=${(e: Event) => (this.off = { ...this.off, last: text(e) })}
        /></label>
        <button ?disabled=${!first || this.busy.has("add_holiday")} @click=${add}>Add</button>
      </div>
    </section>`;
  }

  private notifications(people: Member[]) {
    const at = this.house.reminder;
    const remind = (time: string | null) =>
      this.act("set_reminder", { at: time }, time ? "Reminder saved" : "No more daily reminders");
    const linked = people.filter((m) => m.ha_user_id);
    return html`<section aria-labelledby="notify">
      <div class="title"><h2 id="notify">Notifications</h2></div>
      <p>
        Parents hear when something needs an answer, and can answer from the notification. Kids with
        their own phone get the good news.
      </p>
      ${linked.map((member) => this.phones(member))}
      <label class="tick">
        <input
          type="checkbox"
          .checked=${!!at}
          @change=${(e: Event) => remind((e.target as HTMLInputElement).checked ? "17:00" : null)}
        />
        Remind everyone once a day what's left
      </label>
      ${
        at
          ? html`<label
              >At
              <input
                type="time"
                .value=${at}
                @change=${(e: Event) => text(e) && void remind(text(e))}
            /></label>`
          : nothing
      }
    </section>`;
  }

  private phones(member: Member) {
    const phones = this.house.phones.filter((p) => p.login === member.ha_user_id);
    const every = phones.length > 1 ? "all their phones" : "on";
    const choices: [string | null, string][] = [
      [null, every],
      ...(phones.length > 1 ? phones.map((p) => [p.id, p.name] as [string, string]) : []),
      ["off", "off"],
    ];
    // A phone that's gone counts as all of them, as it does when sending.
    const value = choices.some(([v]) => v === member.notify) ? member.notify : null;
    const change = (notify: string | null) =>
      this.act("save_member", { member_id: member.id, notify }, `${member.name}: saved`);
    const test = () =>
      this.act(
        "test_phones",
        { member_id: member.id },
        "Sent. If it doesn't arrive, check that the app may show notifications",
      );
    return html`<div class="row">
      <p>
        <strong>${member.name}</strong>
        <small
          >${
            phones.length
              ? phones.map((p) => p.name).join(", ")
              : `No phone yet. Sign in to the Home Assistant app on it as ${
                  this.house.logins.find((l) => l.id === member.ha_user_id)?.name ?? member.name
                }, and allow notifications.`
          }</small
        >
      </p>
      ${
        phones.length
          ? html`<div class="btns">
              ${choose(`Notifications for ${member.name}`, value, choices, change)}
              <button
                aria-label="Send ${member.name} a test"
                ?disabled=${value === "off" || this.busy.has("test_phones")}
                @click=${test}
              >
                Send a test
              </button>
            </div>`
          : nothing
      }
    </div>`;
  }

  private screens() {
    const people = new Set(this.house.members.filter((m) => !m.archived).map((m) => m.ha_user_id));
    const free = this.house.logins.filter((login) => !people.has(login.id));
    const set = (id: string, on: boolean) => {
      const ids = this.house.screens.filter((s) => s !== id);
      void this.act(
        "set_screens",
        { ha_user_ids: on ? [...ids, id] : ids },
        on ? "That login now shows the wall" : "That login no longer shows the wall",
      );
    };
    return html`<section aria-labelledby="walls">
      <div class="title">
        <h2 id="walls">Shared screens</h2>
        <button @click=${() => go(this, "wall")}>See the wall</button>
      </div>
      <p>
        A login that shows everyone's chores, like the one on the wall. It can mark things done for
        any kid, but can't approve or change anything.
      </p>
      ${free.map(
        (login) =>
          html`<label class="tick">
            <input
              type="checkbox"
              .checked=${this.house.screens.includes(login.id)}
              @change=${(e: Event) => set(login.id, (e.target as HTMLInputElement).checked)}
            />
            ${login.name ?? "(no name)"}
          </label>`,
      )}
    </section>`;
  }

  static styles = [
    shared,
    page,
    css`
      .kid {
        border-top: 8px solid var(--c, var(--line));
        margin-bottom: 14px;
      }
      .kid > .row {
        border-top: 0;
      }
      .row strong {
        font-size: 1.1em;
      }
      .box {
        background: var(--tint, light-dark(#f5f3f7, #24252b));
        border-radius: 16px;
        padding: 14px 16px;
        margin-bottom: 14px;
      }
      .box > .line:first-child {
        margin-top: 0;
      }
      .box li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 0;
        border-bottom: 1px solid var(--line);
      }
      .box li span:last-child {
        white-space: nowrap;
      }
      .swatch:not(:nth-of-type(1)) {
        background: var(--c);
        color: var(--ct);
        border-color: transparent;
        width: 46px;
        padding: 0;
      }
      .swatch[aria-pressed="true"]:not(:nth-of-type(1)) {
        outline: 3px solid var(--ink);
        outline-offset: 2px;
      }
    `,
  ];
}
