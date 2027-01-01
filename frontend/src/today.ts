// The parents' screen: what needs an answer, then everyone's day.

import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { shared } from "./styles";
import type { Act, Ask, Board, Item, Kid, Turn } from "./types";
import { colorOf, daysFrom, nameOf, namesOf, points, show, when } from "./words";

const NOTES = ["Nearly, have another look", "One bit was missed", "Please put things away too"];
/** A correction only stands until the kids themselves say something new. */
const told = (turn: Turn) => `${turn.turn_id}/${turn.done_on}/${turn.kids.join()}`;
const THANKS = ["Great job!", "Thank you!"];

@customElement("chorecontrol-today")
export class Today extends LitElement {
  @property({ attribute: false }) board!: Board;
  @property({ attribute: false }) act!: Act;
  @property({ attribute: false }) busy!: ReadonlySet<string>;
  /** The chore being sent back, while its note is chosen. */
  @state() private redoing: number | null = null;
  /** Corrections to who did a shared chore. */
  @state() private doers: Record<string, number[]> = {};

  render() {
    const chores = this.board.chores_to_check ?? [];
    const rewards = this.board.rewards_to_ok ?? [];
    return html`<div class="page">
      ${
        chores.length || rewards.length
          ? html`<div class="waits">
              ${chores.length ? this.toCheck(chores) : nothing}
              ${rewards.length ? this.toOk(rewards) : nothing}
            </div>`
          : html`<p class="calm">Nothing is waiting for you.</p>`
      }
      ${this.board.holiday ? html`<p class="calm">It's a day off. Regular chores are paused.</p>` : nothing}
      <div class="duo">
        ${repeat(
          this.board.kids,
          (kid) => kid.id,
          (kid) => this.kid(kid),
        )}
        ${this.grabs()} ${this.soon()}
      </div>
    </div>`;
  }

  private toCheck(turns: Turn[]) {
    const all = () =>
      this.act(
        "approve",
        { turn_ids: turns.map((turn) => turn.turn_id) },
        `${turns.length} chores approved`,
      );
    return html`<section class="wait" aria-labelledby="check">
      <header>
        <h2 id="check">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M7.5 12.5l3 3 6-6.5" /></svg
          >Chores to check (${turns.length})
        </h2>
        ${
          turns.length > 1
            ? html`<button ?disabled=${this.busy.has("approve")} @click=${all}>
                Approve all chores
              </button>`
            : nothing
        }
      </header>
      ${repeat(
        turns,
        (turn) => turn.turn_id,
        (turn) => this.check(turn),
      )}
    </section>`;
  }

  private check(turn: Turn) {
    const doers = this.doers[told(turn)] ?? turn.kids;
    const days = turn.done_on ? daysFrom(this.board.today, turn.done_on) : 0;
    const done =
      days === 0
        ? "today"
        : days === -1
          ? "yesterday"
          : show(turn.done_on!, { weekday: "short", day: "numeric", month: "short" });
    const shared = turn.who === "together";
    const able = this.board.kids.filter((k) => [...turn.kids, ...turn.could_join].includes(k.id));
    return html`<div class="row">
      <p>
        <strong>${namesOf(this.board, turn.kids)}: ${turn.name}</strong>
        <small>${points(turn.points)}${shared ? " each" : ""} · done ${done}</small>
      </p>
      ${
        shared && able.length > 1
          ? html`<div class="who" role="group" aria-label="Who helped with ${turn.name}">
              <small>Who helped?</small>
              ${able.map(
                (kid) =>
                  html`<button
                    aria-pressed=${doers.includes(kid.id)}
                    @click=${() => this.toggle(turn, doers, kid.id)}
                  >
                    ${doers.includes(kid.id) ? "✓ " : ""}${kid.name}
                  </button>`,
              )}
            </div>`
          : nothing
      }
      ${this.redoing === turn.turn_id ? this.notes(turn) : this.answer(turn, doers)}
    </div>`;
  }

  private toggle(turn: Turn, doers: number[], kid: number): void {
    const next = doers.includes(kid) ? doers.filter((k) => k !== kid) : [...doers, kid];
    if (next.length) this.doers = { ...this.doers, [told(turn)]: next };
  }

  private answer(turn: Turn, doers: number[]) {
    const what = `${turn.name}, ${namesOf(this.board, turn.kids)}`;
    return html`<div class="btns">
      <button aria-label="Redo ${what}" @click=${() => this.ask(turn.turn_id)}>Redo</button>
      <button
        class="solid"
        aria-label="Approve ${what}"
        ?disabled=${this.busy.has("approve")}
        @click=${() => this.approve(turn, doers)}
      >
        Approve
      </button>
    </div>`;
  }

  private async ask(turn: number): Promise<void> {
    this.redoing = turn;
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>(".notes button")?.focus();
  }

  private approve(turn: Turn, doers: number[]): void {
    const changed = turn.who === "together" && this.doers[told(turn)];
    void this.act(
      "approve",
      { turn_ids: [turn.turn_id], ...(changed ? { kids: doers } : {}) },
      `Approved. Say something to ${namesOf(this.board, doers)}?`,
      {
        offer: THANKS.map((words) => ({
          label: words,
          run: () =>
            void this.act("thank", { turn_id: turn.turn_id, words }, "It will show on the wall"),
        })),
      },
    );
  }

  private notes(turn: Turn) {
    const send = (note: string) => {
      this.redoing = null;
      void this.act(
        "redo",
        { turn_id: turn.turn_id, note: note.trim() },
        "Sent back, still worth full points",
      );
    };
    return html`<form
      class="notes"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        send(new FormData(e.target as HTMLFormElement).get("note") as string);
      }}
    >
      ${NOTES.map(
        (note) => html`<button type="button" @click=${() => send(note)}>${note}</button>`,
      )}
      <input
        name="note"
        maxlength="200"
        aria-label="Your own note"
        placeholder="Or your own words"
      />
      <button class="solid">Send back</button>
      <button type="button" class="plain" @click=${() => (this.redoing = null)}>Cancel</button>
    </form>`;
  }

  private toOk(asks: Ask[]) {
    const ids = asks.map((ask) => ask.redemption_id);
    return html`<section class="wait gift" aria-labelledby="ok">
      <header>
        <h2 id="ok">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C9 8 6.5 6.5 7 4.5S11 3 12 8c1-5 4.5-5.5 5-3.5S15 8 12 8"
            /></svg
          >Rewards to OK (${asks.length})
        </h2>
        ${
          asks.length > 1
            ? html`<button
                ?disabled=${this.busy.has("approve_rewards")}
                @click=${() =>
                  this.act(
                    "approve_rewards",
                    { redemption_ids: ids },
                    `${asks.length} rewards approved`,
                  )}
              >
                Approve all rewards
              </button>`
            : nothing
        }
      </header>
      ${repeat(
        asks,
        (ask) => ask.redemption_id,
        (ask) => {
          const kid = nameOf(this.board, ask.kid_id);
          return html`<div class="row">
            <p>
              <strong>${kid}: ${ask.name}</strong>
              <small>Spends ${points(ask.cost)}, ${ask.left} left after</small>
            </p>
            <div class="btns">
              <button
                aria-label="Not now: ${ask.name}, ${kid}"
                ?disabled=${this.busy.has("decline_reward")}
                @click=${() =>
                  this.act(
                    "decline_reward",
                    { redemption_id: ask.redemption_id },
                    `${points(ask.cost)} given back to ${kid}`,
                  )}
              >
                Not now
              </button>
              <button
                class="solid"
                aria-label="Approve ${ask.name}, ${kid}"
                ?disabled=${this.busy.has("approve_rewards")}
                @click=${() =>
                  this.act(
                    "approve_rewards",
                    { redemption_ids: [ask.redemption_id] },
                    `${ask.name} approved for ${kid}`,
                  )}
              >
                Approve
              </button>
            </div>
          </div>`;
        },
      )}
    </section>`;
  }

  private kid(kid: Kid) {
    const today = this.board.today;
    const todo = (item: Item) =>
      html`<li>
        <span>${item.name}</span>
        <span class=${item.timing === "late" ? "late" : ""}>${when(item, today, true)}</span>
      </li>`;
    return html`<section class="kid ${colorOf(this.board, kid)}" aria-label=${kid.name}>
      <div class="top">
        <h2>${kid.name}</h2>
        <strong>${points(kid.points)}</strong>
      </div>
      <small>
        ${kid.total ? `${kid.finished} of ${kid.total} done today` : "Nothing due today"}${
          kid.goal ? ` · saving for ${kid.goal.name}` : ""
        }
      </small>
      <ul>
        ${kid.todo.map(todo)}
        ${kid.done.map(
          (turn) =>
            html`<li>
              <span>✓ ${turn.name}</span>
              <span>${turn.state === "waiting" ? "waiting for you" : "approved"}</span>
            </li>`,
        )}
        ${[...kid.early, ...kid.bonus].map(
          (item) =>
            html`<li>
              <span>${item.name}</span>
              <span>${when(item, today, true)}${item.bonus ? ", optional" : ", can do early"}</span>
            </li>`,
        )}
      </ul>
    </section>`;
  }

  private grabs() {
    const items = this.board.up_for_grabs;
    return html`<section class="kid sun" aria-label="Up for grabs">
      <h2>Up for grabs</h2>
      <ul>
        ${
          items.length
            ? items.map(
                (item) =>
                  html`<li>
                    <span>${item.name}</span>
                    <span class=${item.timing === "late" ? "late" : ""}
                      >${when(item, this.board.today, true)}</span
                    >
                  </li>`,
              )
            : html`<li>Nothing right now</li>`
        }
      </ul>
    </section>`;
  }

  private soon() {
    const { coming_up = [], slipped = [], today } = this.board;
    const days = [...new Set(coming_up.map((entry) => entry.due))];
    const who = (entry: (typeof coming_up)[number]) =>
      entry.who === "anyone" ? "" : ` (${namesOf(this.board, entry.kids)})`;
    return html`<section class="kid line" aria-label="Coming up">
      <h2>Coming up</h2>
      <ul>
        ${
          days.length
            ? days.map(
                (day) =>
                  html`<li>
                    <span
                      >${daysFrom(today, day) === 1 ? "Tomorrow" : show(day, { weekday: "long" })}</span
                    >
                    <span
                      >${coming_up
                        .filter((entry) => entry.due === day)
                        .map((entry) => entry.name + who(entry))
                        .join(", ")}</span
                    >
                  </li>`,
              )
            : html`<li>Only the daily chores</li>`
        }
      </ul>
      ${
        slipped.length
          ? html`<p class="slipped">
              <small>
                Didn't happen:
                ${slipped
                  .map((s) => s.name + (s.kid_id ? ` (${nameOf(this.board, s.kid_id)})` : ""))
                  .join(", ")}.
                No points lost, and the kids don't see this.
              </small>
            </p>`
          : nothing
      }
    </section>`;
  }

  static styles = [
    shared,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      .page {
        max-width: 1080px;
        margin: 0 auto;
        padding: 0 16px 120px;
      }
      h2 {
        font-size: 20px;
      }
      .calm {
        margin: 16px 0 22px;
      }
      .waits {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
        margin: 0 -16px 22px;
      }
      .wait {
        background: var(--sun);
        color: #1d1b22;
        padding: 16px;
      }
      .wait h2 {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 0 auto 0 0;
      }
      .wait h2 svg {
        width: 28px;
        height: 28px;
        flex: none;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .wait > header {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        min-height: 44px;
        margin-bottom: 12px;
      }
      .wait small {
        color: #4b3c0c;
      }
      .wait button,
      .wait input {
        background: #fff;
        color: #1d1b22;
        border-color: #fff;
      }
      .wait button:hover {
        border-color: #1d1b22;
      }
      .wait .solid,
      .who [aria-pressed="true"] {
        background: #1d1b22;
        color: #fff;
        border-color: #1d1b22;
      }
      .wait .solid:hover {
        border-color: #fff;
      }
      .wait .plain {
        background: none;
        border-color: transparent;
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .wait.gift {
        background: #0b6b57;
        color: #fff;
      }
      .gift small {
        color: #d5efe8;
      }
      .gift button {
        background: none;
        color: #fff;
        border-color: #fff;
      }
      .gift .solid {
        background: #fff;
        color: #0b6b57;
        border-color: #fff;
      }
      .gift button:hover {
        box-shadow: 0 0 0 2px #fff;
      }
      .gift :focus-visible {
        outline-color: #fff;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 12px;
        align-items: center;
        padding: 12px 0;
        border-top: 1px solid #0003;
      }
      .gift .row {
        border-color: #fff5;
      }
      .row > p {
        flex: 1 1 190px;
        overflow-wrap: anywhere;
      }
      .row > p small {
        display: block;
      }
      .btns,
      .notes,
      .who {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .who {
        order: 1;
        flex-basis: 100%;
      }
      .notes {
        flex-basis: 100%;
      }
      .notes input {
        flex: 1 1 180px;
        min-height: 44px;
        border: 2px solid #fff;
        border-radius: 12px;
        padding: 6px 12px;
      }
      .notes input::placeholder {
        color: #5b5763;
        opacity: 1;
      }
      .duo {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
        gap: 22px 32px;
      }
      .kid {
        border-top: 8px solid var(--c);
        padding-top: 10px;
      }
      .sun {
        --c: var(--sun);
      }
      .line {
        --c: var(--line);
      }
      .kid .top {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 12px;
      }
      .kid ul {
        margin-top: 6px;
      }
      .kid li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 7px 0;
        border-top: 1px solid var(--line);
        overflow-wrap: anywhere;
      }
      .kid li span + span {
        color: var(--soft);
        text-align: right;
        font-size: 14px;
      }
      .kid li .late {
        font-weight: 600;
        color: var(--ink);
      }
      .slipped {
        margin-top: 12px;
      }
    `,
  ];
}
