// Every chore, and the form that makes one.

import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { choose, go, inRange, number, page, pictures, text } from "./forms";
import { shared } from "./styles";
import type { Act, Board, Chore, Household, Member, Read, Schedule } from "./types";
import { DAYS, NTH, daysFrom, days, list, points, schedule, show, whose } from "./words";

type Month = "day" | "last" | "nth";

interface Draft {
  id: number | null;
  name: string;
  description: string;
  icon: string | null;
  points: number;
  who: Chore["who"];
  kids: number[];
  when: Schedule["kind"];
  start: string;
  until: string | null;
  unit: Schedule["unit"];
  every: number;
  weekdays: number[];
  month: Month;
  monthDay: number;
  nth: number;
  nthWeekday: number;
  gap: number | null;
  early: number;
  late: number | null;
  check: boolean;
  autoApprove: number | null;
  bonus: boolean;
}

const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;

const TEMPLATES: (Partial<Draft> & { name: string })[] = [
  { name: "Make your bed", icon: "mdi:bed", points: 2, unit: "day", check: false, late: 0 },
  { name: "Dishes", icon: "mdi:silverware-fork-knife", who: "turns", unit: "day", late: 0 },
  { name: "Take out the trash", icon: "mdi:trash-can", who: "turns" },
  { name: "Clean your room", icon: "mdi:broom", points: 10, weekdays: [5], early: 2 },
  { name: "Feed the pet", icon: "mdi:paw", points: 2, who: "turns", unit: "day", late: 0 },
  { name: "Read for 20 minutes", icon: "mdi:book-open-variant", unit: "day", late: 0 },
  { name: "Change the cat litter", icon: "mdi:cat", who: "anyone", when: "after", gap: 3 },
  {
    name: "Rake the leaves",
    icon: "mdi:leaf",
    points: 20,
    who: "together",
    when: "anytime",
    gap: null,
  },
];

const WHO: [Draft["who"], string, string][] = [
  ["each", "Each", "Every kid has their own"],
  ["anyone", "Anyone", "First to do it gets it"],
  ["turns", "Take turns", "One kid at a time, rotating"],
  ["together", "Together", "Everyone who helps gets full points"],
];
const WHEN: [Draft["when"], string, string][] = [
  ["once", "One time", "On a date"],
  ["repeat", "Repeats", "Days, weeks or months"],
  ["after", "After it's done", "Counts from last time"],
  ["anytime", "Anytime", "No due date"],
];
const SPAN = [1, 2, 3, 7, 14];

function toSchedule(d: Draft): Schedule {
  const monthly = d.when === "repeat" && d.unit === "month";
  const dated = d.when !== "anytime";
  return {
    kind: d.when,
    start: d.start,
    until: d.when === "once" ? null : d.until,
    unit: d.when === "repeat" ? d.unit : "day",
    every: d.when === "repeat" ? d.every : 1,
    weekdays: d.when === "repeat" && d.unit === "week" ? d.weekdays : [],
    month_day: monthly && d.month !== "nth" ? (d.month === "last" ? -1 : d.monthDay) : null,
    nth: monthly && d.month === "nth" ? d.nth : null,
    nth_weekday: monthly && d.month === "nth" ? d.nthWeekday : null,
    gap: d.when === "after" || d.when === "anytime" ? d.gap : null,
    early: dated ? d.early : 0,
    late: dated && d.when !== "after" ? d.late : 0,
  };
}

function fromChore(chore: Chore, blank: Draft): Draft {
  const s = chore.schedule;
  return {
    ...blank,
    id: chore.id,
    name: chore.name,
    description: chore.description,
    icon: chore.icon,
    points: chore.points,
    who: chore.who,
    kids: [...chore.kids],
    when: s.kind,
    start: s.start,
    until: s.until,
    unit: s.kind === "repeat" ? s.unit : blank.unit,
    every: s.every,
    weekdays: s.weekdays.length ? s.weekdays : blank.weekdays,
    month: s.nth !== null ? "nth" : s.month_day === -1 ? "last" : "day",
    monthDay: s.month_day && s.month_day > 0 ? s.month_day : blank.monthDay,
    nth: s.nth ?? blank.nth,
    nthWeekday: s.nth_weekday ?? blank.nthWeekday,
    gap: s.kind === "after" || s.kind === "anytime" ? s.gap : blank.gap,
    early: s.early,
    late: s.late,
    check: chore.needs_approval,
    autoApprove: chore.auto_approve_days,
    bonus: chore.bonus,
  };
}

@customElement("chorecontrol-chores")
export class Chores extends LitElement {
  @property({ attribute: false }) board!: Board;
  @property({ attribute: false }) house!: Household;
  @property({ attribute: false }) act!: Act;
  @property({ attribute: false }) read!: Read;
  @property({ attribute: false }) busy!: ReadonlySet<string>;
  /** "new", a chore's number, or nothing for the list. */
  @property() open = "";
  @state() private only: number | null = null;
  @state() private draft: Draft | null = null;
  @state() private next: { due: string | null; kids: number[] }[] = [];
  @state() private wrong = "";
  @state() private tried = false;
  private asked = "";

  private get kids(): Member[] {
    return this.house.members.filter((m) => m.role === "kid" && !m.archived);
  }

  private names(ids: number[]): string[] {
    return ids.map((id) => this.house.members.find((m) => m.id === id)?.name ?? "");
  }

  private blank(): Draft {
    const today = this.board.today;
    return {
      id: null,
      name: "",
      description: "",
      icon: null,
      points: 5,
      who: "each",
      kids: this.kids.map((kid) => kid.id),
      when: "repeat",
      start: today,
      until: null,
      unit: "week",
      every: 1,
      weekdays: [weekday(today)],
      month: "day",
      monthDay: Number(today.slice(8)),
      nth: 1,
      nthWeekday: 5,
      gap: 3,
      early: 0,
      late: 1,
      check: true,
      autoApprove: null,
      bonus: false,
    };
  }

  willUpdate(changed: Map<string, unknown>): void {
    if (!changed.has("open")) return;
    this.tried = false;
    this.next = [];
    this.asked = this.wrong = "";
    const chore = this.house.chores.find((c) => String(c.id) === this.open);
    this.draft = chore ? fromChore(chore, this.blank()) : this.open === "new" ? this.blank() : null;
  }

  updated(): void {
    void this.preview();
  }

  /** The same dates the real schedule will give, worked out by the same code. */
  private async preview(): Promise<void> {
    const d = this.draft;
    if (!d || this.problem(d, false)) return;
    const question = { schedule: toSchedule(d), who: d.who, kids: d.kids };
    const key = JSON.stringify(question);
    if (key === this.asked) return;
    this.asked = key;
    try {
      const next = await this.read<typeof this.next>("preview", question);
      if (key === this.asked) [this.next, this.wrong] = [next, ""];
    } catch (err) {
      if (key === this.asked)
        [this.next, this.wrong] = [[], (err as { message?: string }).message ?? ""];
    }
  }

  private problem(d: Draft, named = true): string {
    if (named && !d.name.trim()) return "Give it a name to save it.";
    if (!d.kids.length) return "Choose at least one kid.";
    if (named && !inRange(d.points, 0, 999)) return "Points can be 0 to 999.";
    if (!d.start) return "Choose a date.";
    if (d.when === "repeat") {
      if (!inRange(d.every, 1, 365)) return "Repeat every 1 to 365.";
      if (d.unit === "week" && !d.weekdays.length) return "Choose at least one day.";
      if (d.unit === "month" && d.month === "day" && !inRange(d.monthDay, 1, 31))
        return "The day of the month can be 1 to 31.";
    }
    if (d.when === "after" && !inRange(d.gap, 1, 999)) return "Choose how many days after.";
    return "";
  }

  private set(change: Partial<Draft>): void {
    this.draft = { ...this.draft!, ...change };
  }

  render() {
    return html`<div class="page">${this.draft ? this.form(this.draft) : this.all()}</div>`;
  }

  // The list

  private all() {
    const live = this.house.chores.filter((c) => !c.archived);
    const mine = (c: Chore) => this.only === null || c.kids.includes(this.only);
    const order = (a: Chore, b: Chore) => a.name.localeCompare(b.name);
    const going = live.filter((c) => !c.finished && mine(c)).sort(order);
    const over = live.filter((c) => c.finished && mine(c)).sort(order);
    const gone = this.house.chores.filter((c) => c.archived && mine(c)).sort(order);
    return html`<div class="title">
        <h2>Chores</h2>
        ${
          this.kids.length
            ? html`<button class="solid" @click=${() => go(this, "chores/new")}>New chore</button>`
            : nothing
        }
      </div>
      ${
        this.kids.length
          ? nothing
          : html`<p class="empty">
              Add your kids first, under
              <button class="plain" @click=${() => go(this, "family")}>Family</button>
            </p>`
      }
      ${
        live.length > 6 && this.kids.length > 1
          ? html`<div class="btns" role="group" aria-label="Show chores for">
                ${[null, ...this.kids].map(
                  (kid) =>
                    html`<button
                      aria-pressed=${this.only === (kid?.id ?? null)}
                      @click=${() => (this.only = kid?.id ?? null)}
                    >
                      ${kid?.name ?? "Everyone"}
                    </button>`,
                )}
              </div>
              <br />`
          : nothing
      }
      ${
        going.length
          ? repeat(
              going,
              (c) => c.id,
              (c) => this.row(c),
            )
          : this.kids.length
            ? html`<p class="empty">No chores here yet. New chore has ideas to start from.</p>`
            : nothing
      }
      ${
        over.length
          ? html`<details>
              <summary>Finished (${over.length})</summary>
              ${over.map((c) => this.row(c))}
            </details>`
          : nothing
      }
      ${
        gone.length
          ? html`<details>
              <summary>Deleted (${gone.length})</summary>
              ${gone.map(
                (c) =>
                  html`<div class="row">
                    <p><strong>${c.name}</strong></p>
                    <button
                      aria-label="Bring back ${c.name}"
                      @click=${() =>
                        this.act(
                          "archive_chore",
                          { chore_id: c.id, archived: false },
                          `${c.name} is back`,
                        )}
                    >
                      Bring back
                    </button>
                  </div>`,
              )}
            </details>`
          : nothing
      }`;
  }

  private row(c: Chore) {
    const chore_id = c.id;
    const undo = (command: string, data = {}) => ({
      offer: [
        { label: "Undo", run: () => void this.act(command, { chore_id, ...data }, "Undone") },
      ],
    });
    const notes = [
      points(c.points) + (c.who === "together" ? " each" : ""),
      c.bonus ? "optional" : "",
      c.needs_approval ? "" : "no check needed",
    ].filter(Boolean);
    return html`<div class="row">
      <p>
        <strong>${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : nothing}${c.name}</strong
        >${c.paused ? " (paused)" : ""}
        <small>${whose(c.who, this.names(c.kids))}, ${schedule(c.schedule)}</small>
        <small>${notes.join(" · ")}</small>
      </p>
      <div class="btns">
        <button aria-label="Edit ${c.name}" @click=${() => go(this, `chores/${c.id}`)}>Edit</button>
        ${
          c.finished
            ? nothing
            : c.paused
              ? html`<button
                  aria-label="Resume ${c.name}"
                  @click=${() =>
                    this.act(
                      "resume_chore",
                      { chore_id },
                      `${c.name} is on again`,
                      undo("pause_chore"),
                    )}
                >
                  Resume
                </button>`
              : html`<button
                  aria-label="Pause ${c.name}"
                  @click=${() =>
                    this.act(
                      "pause_chore",
                      { chore_id },
                      `${c.name} is paused until you resume it`,
                      undo("resume_chore"),
                    )}
                >
                  Pause
                </button>`
        }
        <button
          aria-label="Delete ${c.name}"
          @click=${() =>
            this.act(
              "archive_chore",
              { chore_id },
              `${c.name} deleted. Points are kept`,
              undo("archive_chore", { archived: false }),
            )}
        >
          Delete
        </button>
      </div>
    </div>`;
  }

  // The form

  private options<T extends string>(
    label: string,
    value: T,
    all: [T, string, string][],
    change: (value: T) => void,
  ) {
    return html`<div class="opts" role="group" aria-label=${label}>
      ${all.map(
        ([v, name, help]) =>
          html`<button type="button" aria-pressed=${v === value} @click=${() => change(v)}>
            ${name}<small>${help}</small>
          </button>`,
      )}
    </div>`;
  }

  private form(d: Draft) {
    return html`<div class="title">
        <h2>${d.id ? "Edit chore" : "New chore"}</h2>
        <button @click=${() => go(this, "chores", true)}>Cancel</button>
      </div>
      <form
        novalidate
        @submit=${(e: SubmitEvent) => {
          e.preventDefault();
          void this.save();
        }}
      >
        <div>
          ${
            d.id
              ? nothing
              : html`<fieldset>
                  <legend>Start from</legend>
                  <div class="btns">
                    ${TEMPLATES.map(
                      (t) =>
                        html`<button
                          type="button"
                          @click=${() => (this.draft = { ...this.blank(), ...t })}
                        >
                          <ha-icon .icon=${t.icon}></ha-icon>${t.name}
                        </button>`,
                    )}
                  </div>
                </fieldset>`
          }
          <fieldset>
            <label class="label" for="name">What</label>
            <input
              id="name"
              class="wide"
              maxlength="60"
              autocomplete="off"
              placeholder="Take out the trash"
              .value=${d.name}
              @input=${(e: Event) => this.set({ name: text(e) })}
            />
          </fieldset>
          <fieldset>
            <legend>Worth</legend>
            <div class="btns">
              ${[2, 5, 10, 20].map(
                (n) =>
                  html`<button
                    type="button"
                    aria-pressed=${d.points === n}
                    @click=${() => this.set({ points: n })}
                  >
                    ${n}
                  </button>`,
              )}
              ${number("Points", d.points, (n) => this.set({ points: n }), 0)} points
            </div>
          </fieldset>
          <fieldset>
            <legend>Who</legend>
            ${this.options("Who", d.who, WHO, (who) => this.set({ who }))} ${this.chooseKids(d)}
          </fieldset>
          <fieldset>
            <legend>When</legend>
            ${this.options("When", d.when, WHEN, (when) => this.switchTo(d, when))} ${this.when(d)}
          </fieldset>
          ${this.more(d)}
        </div>
        ${this.summary(d)}
      </form>`;
  }

  /** One-time chores wait until they're done, unless someone says otherwise. */
  private switchTo(d: Draft, when: Draft["when"]): void {
    const late = when === "once" && d.late === 1 ? null : when !== "once" && !d.late ? 1 : d.late;
    const gap = when === "after" ? (d.gap ?? 3) : d.gap;
    const past = when === "once" && daysFrom(this.board.today, d.start) < 0;
    this.set({ when, late, gap, ...(past ? { start: this.board.today } : {}) });
  }

  private chooseKids(d: Draft) {
    const turns = d.who === "turns" && d.kids.length > 1;
    const toggle = (id: number) =>
      this.set({ kids: d.kids.includes(id) ? d.kids.filter((k) => k !== id) : [...d.kids, id] });
    return html`<div class="line" role="group" aria-label="Which kids">
        ${this.kids.map(
          (kid) =>
            html`<button
              type="button"
              aria-pressed=${d.kids.includes(kid.id)}
              @click=${() => toggle(kid.id)}
            >
              ${d.kids.includes(kid.id) ? "✓ " : ""}${kid.name}
            </button>`,
        )}
      </div>
      ${
        turns
          ? html`<div class="line">
              <span>Order: ${this.names(d.kids).join(", then ")}</span>
              <button
                type="button"
                class="plain"
                @click=${() => this.set({ kids: [...d.kids.slice(1), d.kids[0]!] })}
              >
                Move the first to the end
              </button>
            </div>`
          : nothing
      }`;
  }

  private date(label: string, value: string, change: (day: string) => void) {
    return html`<label
      >${label}
      <input type="date" .value=${value} @change=${(e: Event) => change(text(e))} />
    </label>`;
  }

  private when(d: Draft) {
    const from = (label: string) =>
      html`<div class="line">${this.date(label, d.start, (start) => this.set({ start }))}</div>`;
    if (d.when === "once") return from("On");
    if (d.when === "after")
      return html`<div class="line">
          Due ${number("Days after", d.gap ?? NaN, (gap) => this.set({ gap }))} days after it was
          last done
        </div>
        ${from("First time")}`;
    if (d.when === "anytime")
      return html`<div class="line">
        Then available again
        ${choose<number | null>(
          "Available again",
          d.gap,
          [
            [null, "never, just once"],
            [0, "straight away"],
            [1, "after 1 day"],
            [3, "after 3 days"],
            [7, "after a week"],
            [14, "after 2 weeks"],
            [30, "after 30 days"],
          ],
          (gap) => this.set({ gap }),
          (gap) => `after ${days(gap ?? 0)}`,
        )}
      </div>`;
    return html`<div class="line">
        Every ${number("Every", d.every, (every) => this.set({ every }), 1, 365)}
        ${choose<Draft["unit"]>(
          "Unit",
          d.unit,
          [
            ["day", d.every === 1 ? "day" : "days"],
            ["week", d.every === 1 ? "week" : "weeks"],
            ["month", d.every === 1 ? "month" : "months"],
          ],
          (unit) => this.set({ unit }),
        )}
      </div>
      ${d.unit === "week" ? this.weekdays(d) : nothing}
      ${d.unit === "month" ? this.month(d) : nothing} ${from("Starting")}`;
  }

  private weekdays(d: Draft) {
    const toggle = (day: number) =>
      this.set({
        weekdays: d.weekdays.includes(day)
          ? d.weekdays.filter((x) => x !== day)
          : [...d.weekdays, day].sort(),
      });
    return html`<div class="line" role="group" aria-label="Days of the week">
      ${DAYS.map(
        (name, day) =>
          html`<button
            type="button"
            aria-label=${name}
            aria-pressed=${d.weekdays.includes(day)}
            @click=${() => toggle(day)}
          >
            ${name.slice(0, 2)}
          </button>`,
      )}
    </div>`;
  }

  private month(d: Draft) {
    return html`<div class="line">
      On
      ${choose<Month>(
        "Day of the month",
        d.month,
        [
          ["day", "a day of the month"],
          ["last", "the last day"],
          ["nth", "a weekday"],
        ],
        (month) => this.set({ month }),
      )}
      ${
        d.month === "day"
          ? number("Which day", d.monthDay, (monthDay) => this.set({ monthDay }), 1, 31)
          : nothing
      }
      ${
        d.month === "nth"
          ? html`${choose(
              "Which one",
              d.nth,
              [1, 2, 3, 4, -1].map((n) => [n, `the ${NTH[String(n)]}`] as [number, string]),
              (nth) => this.set({ nth }),
            )}
            ${choose(
              "Weekday",
              d.nthWeekday,
              DAYS.map((name, day) => [day, name] as [number, string]),
              (nthWeekday) => this.set({ nthWeekday }),
            )}`
          : nothing
      }
    </div>`;
  }

  private more(d: Draft) {
    const dated = d.when !== "anytime";
    const closes = dated && d.when !== "after";
    const sum = [
      dated ? (d.early ? `up to ${days(d.early)} early` : "not early") : "",
      closes
        ? d.late === null
          ? "stays until it's done"
          : d.late
            ? `stays open ${days(d.late)} after`
            : "that day only"
        : "",
      d.check ? "a parent checks it" : "no check needed",
      d.bonus ? "optional" : "",
    ].filter(Boolean);
    return html`<details>
      <summary>More options <small>${sum.join(" · ")}</small></summary>
      ${
        dated
          ? html`<div class="line">
              Can be done early
              ${choose(
                "Can be done early",
                d.early,
                [
                  [0, "no, only on the day"],
                  ...SPAN.map((n) => [n, `up to ${days(n)} before`] as [number, string]),
                ],
                (early) => this.set({ early }),
                (n) => `up to ${days(n)} before`,
              )}
            </div>`
          : nothing
      }
      ${
        closes
          ? html`<div class="line">
              If it isn't done, keep it open
              ${choose<number | null>(
                "Keep it open",
                d.late,
                [
                  [0, "no, just that day"],
                  ...SPAN.map((n) => [n, `${days(n)} more`] as [number, string]),
                  [null, "until it's done"],
                ],
                (late) => this.set({ late }),
                (n) => `${days(n ?? 0)} more`,
              )}
            </div>`
          : nothing
      }
      <div class="line">
        A parent checks it
        ${choose(
          "A parent checks it",
          d.check,
          [
            [true, "yes, then points are given"],
            [false, "no, points straight away"],
          ],
          (check) => this.set({ check }),
        )}
      </div>
      ${
        d.check
          ? html`<div class="line">
              If nobody checks it
              ${choose<number | null>(
                "If nobody checks it",
                d.autoApprove,
                [
                  [null, "keep waiting"],
                  ...SPAN.slice(0, 4).map(
                    (n) => [n, `approve it after ${days(n)}`] as [number, string],
                  ),
                ],
                (autoApprove) => this.set({ autoApprove }),
                (n) => `approve it after ${days(n ?? 0)}`,
              )}
            </div>`
          : nothing
      }
      ${
        d.when === "repeat"
          ? html`<div class="line">
              ${this.date("Ends (optional)", d.until ?? "", (day) => this.set({ until: day || null }))}
              ${
                d.until
                  ? html`<button
                      type="button"
                      class="plain"
                      @click=${() => this.set({ until: null })}
                    >
                      No end
                    </button>`
                  : nothing
              }
            </div>`
          : nothing
      }
      ${
        dated
          ? html`<label class="tick line">
              <input
                type="checkbox"
                .checked=${d.bonus}
                @change=${(e: Event) => this.set({ bonus: (e.target as HTMLInputElement).checked })}
              />
              Optional: nice to do, never overdue
            </label>`
          : nothing
      }
      <div class="line">
        <label class="label" for="about">Notes for the kids</label>
        <textarea
          id="about"
          rows="2"
          maxlength="300"
          placeholder="Both bins, and put a new bag in"
          .value=${d.description}
          @input=${(e: Event) => this.set({ description: text(e) })}
        ></textarea>
      </div>
      <p class="label line">Picture</p>
      ${pictures(d.icon, (icon) => this.set({ icon }))}
    </details>`;
  }

  private summary(d: Draft) {
    const problem = this.problem(d);
    const whoOn = (kids: number[]) =>
      d.who === "anyone"
        ? "Anyone"
        : d.who === "together"
          ? "Together"
          : kids.length === this.kids.length && kids.length > 2
            ? "Everyone"
            : list(this.names(kids));
    const date = (day: string) =>
      show(day, {
        weekday: "short",
        day: "numeric",
        month: "short",
        ...(day.slice(0, 4) !== this.board.today.slice(0, 4) ? { year: "numeric" } : {}),
      });
    const dates = this.problem(d, false) ? [] : this.next;
    const row = (when: string, who: string) =>
      html`<li><strong>${when}</strong><span>${who}</span></li>`;
    const total = d.who === "together" ? " for everyone who helps" : "";
    return html`<aside aria-label="What this will do">
      <h3>${d.name.trim() || "This chore"}</h3>
      <p>
        ${
          this.problem(d, false)
            ? nothing
            : html`${whose(d.who, this.names(d.kids))}, ${schedule(toSchedule(d))}.`
        }
        ${inRange(d.points, 0, 999) ? `${points(d.points)}${total}.` : nothing}
      </p>
      <ol>
        ${dates.map(({ due, kids }) => row(due ? date(due) : "From today", whoOn(kids)))}
        ${
          d.when === "after" && dates.length
            ? row(
                `Then ${days(d.gap ?? 0)} after`,
                whoOn(d.who === "turns" ? [d.kids[1] ?? d.kids[0]!] : d.kids),
              )
            : nothing
        }
      </ol>
      ${
        !dates.length && this.asked && !this.wrong && !this.problem(d, false)
          ? html`<p>No dates left. Choose a later one.</p>`
          : nothing
      }
      <button ?disabled=${this.busy.has("save_chore")}>
        ${d.id ? "Save changes" : "Save chore"}
      </button>
      <p role="alert"><small>${this.wrong || (this.tried ? problem : "")}</small></p>
    </aside>`;
  }

  private async save(): Promise<void> {
    const d = this.draft!;
    this.tried = true;
    if (this.problem(d)) return;
    const ok = await this.act(
      "save_chore",
      {
        ...(d.id ? { chore_id: d.id } : {}),
        name: d.name.trim(),
        description: d.description.trim(),
        icon: d.icon,
        who: d.who,
        kids: d.kids,
        schedule: toSchedule(d),
        points: d.points,
        needs_approval: d.check,
        auto_approve_days: d.check ? d.autoApprove : null,
        bonus: d.when === "anytime" ? false : d.bonus,
      },
      d.id ? `${d.name.trim()} saved` : `${d.name.trim()} added`,
      d.id ? undefined : { offer: [{ label: "Add another", run: () => go(this, "chores/new") }] },
    );
    if (ok) go(this, "chores", true);
  }

  static styles = [shared, page];
}
