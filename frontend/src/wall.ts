// The kids' screen: a column each, and one for whatever is up for grabs.

import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { shared } from "./styles";
import type { Act, Board, Item, Key, Kid, Me, Turn } from "./types";
import { approvedByYou, colorOf, nameOf, namesOf, points, when } from "./words";

const same = (a: Key, b: Key) =>
  a.chore_id === b.chore_id && a.period === b.period && a.slot === b.slot;
const id = (key: Key) => `${key.chore_id}/${key.period}/${key.slot}`;

const star = (on: boolean) =>
  html`<svg viewBox="0 0 24 24" class=${on ? "on" : ""}>
    <path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" />
  </svg>`;

@customElement("chorecontrol-wall")
export class Wall extends LitElement {
  @property({ attribute: false }) board!: Board;
  @property({ attribute: false }) me!: Me;
  @property({ attribute: false }) act!: Act;
  @property({ attribute: false }) busy!: ReadonlySet<string>;
  @property() tab: "chores" | "rewards" = "chores";
  /** Who has been picked so far for each shared chore. */
  @state() private picked: Record<string, number[]> = {};

  /** Forget half-made choices, when nobody has been here for a while. */
  rest(): void {
    this.picked = {};
  }

  private done(item: Item, kids: number[], turnKids = kids): void {
    const names = namesOf(this.board, turnKids);
    const each = turnKids.length > 1 ? " each" : "";
    const { chore_id, period, slot } = item;
    void this.act(
      "done",
      { chore_id, period, slot, kids },
      `Nice one, ${names}! +${item.points}${each}`,
      {
        then: () => {
          const parents = this.me.role === "parent" && item.needs_approval;
          const turn = this.board.kids.flatMap((k) => k.done).find((t) => same(t, item));
          const finished = this.board.kids.filter(
            (k) => turnKids.includes(k.id) && k.total > 0 && !k.todo.length && !item.bonus,
          );
          if (finished.length && item.timing !== "early") this.celebrate();
          if (parents) return approvedByYou(names, item.points, each);
          if (!turn || turn.state !== "waiting") return null;
          return `Nice one, ${names}! +${item.points}${each} once a parent has seen it`;
        },
      },
    ).then((ok) => {
      if (ok) this.picked = { ...this.picked, [id(item)]: [] };
    });
  }

  private celebrate(): void {
    this.dispatchEvent(new CustomEvent("celebrate", { bubbles: true, composed: true }));
  }

  private pick(item: Item, kid: number): void {
    const now = this.picked[id(item)] ?? [];
    const next = now.includes(kid) ? now.filter((k) => k !== kid) : [...now, kid];
    this.picked = { ...this.picked, [id(item)]: next };
  }

  render() {
    const own = this.me.role === "kid";
    const kids = own ? this.board.kids.filter((k) => k.id === this.me.member_id) : this.board.kids;
    const chores = this.tab === "chores";
    return html`<div class="frame">
      <div class="cols" style="--n:${kids.length + (chores ? 1 : 0)}">
        ${repeat(
          kids,
          (kid) => kid.id,
          (kid) =>
            html`<section class="col ${colorOf(this.board, kid)}" aria-label=${kid.name}>
              ${this.head(kid)}
              <div class="list">${chores ? this.chores(kid) : this.rewards(kid)}</div>
            </section>`,
        )}
        ${chores ? this.grabs(kids) : nothing}
      </div>
    </div>`;
  }

  private head(kid: Kid) {
    const { goal } = kid;
    const left = goal ? goal.cost - kid.points : 0;
    const more = kid.on_the_way ? `${kid.on_the_way} more on the way` : "";
    return html`<div class="head">
      <div class="top">
        <h2>${kid.name}</h2>
        <b>${kid.points}<small> ${kid.points === 1 ? "point" : "points"}</small></b>
      </div>
      ${
        kid.total
          ? html`<div
              class="stars"
              role="img"
              aria-label="${kid.finished} of ${kid.total} done today"
            >
              ${Array.from({ length: kid.total }, (_, i) => star(i < kid.finished))}
            </div>`
          : nothing
      }
      ${
        goal
          ? html`<div class="meter">
                <i style="width:${Math.min(100, (kid.points / Math.max(1, goal.cost)) * 100)}%"></i>
              </div>
              <small>
                ${left > 0 ? `${left} to go for ${goal.name}` : `You can get ${goal.name}!`}${
                  more ? ` · ${more}` : ""
                }
              </small>`
          : more
            ? html`<small>${more}</small>`
            : this.board.rewards.length && this.tab === "chores"
              ? html`<small>Pick something to save for in Rewards</small>`
              : nothing
      }
    </div>`;
  }

  private chores(kid: Kid) {
    const section = (title: string, items: Item[]) =>
      items.length
        ? html`<h3>${title}</h3>
            ${repeat(items, id, (item) => this.item(item, kid))}`
        : nothing;
    const rest = this.board.holiday
      ? "Day off!"
      : kid.finished
        ? "All done for today!"
        : "Nothing to do today";
    return html`
      ${kid.thanks
        .slice(-2)
        .map((t) => html`<p class="praise"><strong>${t.words}</strong> for: ${t.name}</p>`)}
      ${kid.todo.length ? section("To do", kid.todo) : html`<h3 class="rest">${rest}</h3>`}
      ${section("Can do early", kid.early)} ${section("If you'd like to", kid.bonus)}
      ${
        kid.done.length
          ? html`<h3>Done</h3>
              ${repeat(
                kid.done,
                (turn) => turn.turn_id,
                (turn) =>
                  html`<div class="item ok">
                    <p><strong>✓ ${turn.name}</strong></p>
                    <span
                      >${turn.state === "waiting" ? "a parent will check" : `+${turn.points}`}</span
                    >
                  </div>`,
              )}`
          : nothing
      }
    `;
  }

  private about(item: Item, extra = "") {
    const due = when(item, this.board.today);
    return html`<p>
      <strong
        >${item.icon ? html`<ha-icon .icon=${item.icon}></ha-icon>` : nothing}${item.name}</strong
      >
      <small>${points(item.points)}${extra}${due ? ` · ${due}` : ""}</small>
      ${item.description ? html`<small>${item.description}</small>` : nothing}
    </p>`;
  }

  private item(item: Item, kid: Kid) {
    // Something done together and sent back is finished off for everyone who did it.
    const doers = item.doers.length ? item.doers : [kid.id];
    const kids = this.me.role === "kid" ? [kid.id] : doers;
    return html`<div class="item">
      ${this.about(item)}
      <button
        ?disabled=${this.busy.has("done")}
        aria-label="${item.name}: done by ${kid.name}"
        @click=${() => this.done(item, kids, doers)}
      >
        Done
      </button>
      ${
        item.timing === "redo"
          ? html`<p class="almost">Almost there! ${item.note ?? "Have another look."}</p>`
          : nothing
      }
    </div>`;
  }

  private grabs(kids: Kid[]) {
    const mine = (ids: number[]) => kids.filter((kid) => ids.includes(kid.id));
    const items = this.board.up_for_grabs.filter((item) => mine(item.kids).length);
    const join = this.board.can_join
      .map((turn) => ({ turn, left: mine(turn.could_join) }))
      .filter(({ left }) => left.length);
    return html`<section class="col sun" aria-label="Up for grabs">
      <div class="head">
        <h2>Up for grabs</h2>
        <p>
          Anyone can do these.${this.me.role === "kid" ? "" : " Click your name when it's done."}
        </p>
      </div>
      <div class="list">
        ${items.length || join.length ? nothing : html`<h3 class="rest">Nothing right now</h3>`}
        ${repeat(items, id, (item) => this.grab(item, mine(item.kids)))}
        ${
          join.length
            ? html`<h3>Did you help too?</h3>
                ${join.map(
                  ({ turn, left }) =>
                    html`<div class="item">
                      <p>
                        <strong>${turn.name}</strong>
                        <small>done by ${namesOf(this.board, turn.kids)}</small>
                      </p>
                      <div class="names">
                        ${left.map((kid) => this.name(kid, `${turn.name}: ${kid.name} helped`, () => this.join(turn, kid)))}
                      </div>
                    </div>`,
                )}`
            : nothing
        }
      </div>
    </section>`;
  }

  private join(turn: Turn, kid: Kid): void {
    const { chore_id, period, slot } = turn;
    void this.act(
      "done",
      { chore_id, period, slot, kids: [kid.id] },
      `Thanks for helping, ${kid.name}! +${turn.points} once a parent has seen it`,
    );
  }

  private name(kid: Kid, label: string, click: () => void, pressed?: boolean) {
    return html`<button
      class="pick ${colorOf(this.board, kid)}"
      ?disabled=${this.busy.has("done")}
      aria-label=${label}
      aria-pressed=${pressed ?? nothing}
      @click=${click}
    >
      ${pressed ? "✓ " : ""}${this.me.role === "kid" ? "I did it" : kid.name}
    </button>`;
  }

  private grab(item: Item, kids: Kid[]) {
    // Several kids can be picked for a shared chore, except on a kid's own login.
    const together = item.who === "together" && this.me.role !== "kid";
    const on = this.picked[id(item)] ?? [];
    return html`<div class="item">
      ${this.about(item, item.who === "together" ? " each, do it together" : "")}
      <div class="names">
        ${kids.map((kid) =>
          together
            ? this.name(
                kid,
                `${item.name}: ${kid.name}`,
                () => this.pick(item, kid.id),
                on.includes(kid.id),
              )
            : this.name(kid, `${item.name}: ${kid.name} did it`, () => this.done(item, [kid.id])),
        )}
        ${
          together && on.length
            ? html`<button
                class="now"
                ?disabled=${this.busy.has("done")}
                @click=${() => this.done(item, on)}
              >
                Done${on.length > 1 ? " together" : ""}
              </button>`
            : nothing
        }
      </div>
    </div>`;
  }

  private rewards(kid: Kid) {
    if (!this.board.rewards.length) return html`<h3 class="rest">No rewards yet</h3>`;
    return repeat(
      this.board.rewards,
      (reward) => reward.id,
      (reward) => {
        const { state, why } = kid.rewards[reward.id]!;
        const saving = kid.goal?.id === reward.id;
        const label = (word: string) => `${reward.name}: ${word}, ${kid.name}`;
        const choice =
          state === "ready"
            ? html`<button
                ?disabled=${this.busy.has("ask")}
                aria-label=${label("get this")}
                @click=${() => this.ask(reward.id, reward.name, reward.cost, kid)}
              >
                Get this
              </button>`
            : state === "asked"
              ? html`<span>Asked a parent</span>`
              : saving
                ? html`<span>Saving for this</span>`
                : state === "short"
                  ? html`<button
                      class="pick"
                      ?disabled=${this.busy.has("set_goal")}
                      aria-label=${label("save for this")}
                      @click=${() =>
                        this.act(
                          "set_goal",
                          { kid: kid.id, reward_id: reward.id },
                          `${kid.name} is saving for ${reward.name}`,
                        )}
                    >
                      Save for this
                    </button>`
                  : nothing;
        const left = reward.cost - kid.points;
        const note =
          state === "short" ? `${left} to go` : ["gone", "resting"].includes(state) ? why : "";
        return html`<div class="item ${state === "ready" ? "ready" : ""}">
          <p>
            <strong
              >${reward.icon ? html`<ha-icon .icon=${reward.icon}></ha-icon>` : nothing}${reward.name}</strong
            >
            <small>${points(reward.cost)}${note ? ` · ${note}` : ""}</small>
            ${reward.description ? html`<small>${reward.description}</small>` : nothing}
          </p>
          ${choice}
        </div>`;
      },
    );
  }

  private ask(reward_id: number, name: string, cost: number, kid: Kid): void {
    void this.act("ask", { reward_id, kid: kid.id }, `${name} for ${nameOf(this.board, kid.id)}!`, {
      then: () => {
        const now = this.board.kids.find((k) => k.id === kid.id)?.rewards[reward_id];
        return now?.state === "asked"
          ? `You earned it, ${kid.name}! ${points(cost)} set aside until a parent says yes`
          : null;
      },
    });
  }

  static styles = [
    shared,
    css`
      :host {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .frame {
        flex: 1;
        display: flex;
        container-type: inline-size;
      }
      .cols {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(var(--n), minmax(0, 1fr));
        font-size: clamp(16px, 1.25cqi, 25px);
      }
      @container (max-width: 999px) {
        .cols {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @container (max-width: 619px) {
        .cols {
          grid-template-columns: minmax(0, 1fr);
          align-content: start;
        }
        .cols .head {
          min-height: 0;
        }
      }
      .col {
        background: var(--tint);
      }
      /* Room to scroll past the message at the bottom. */
      .cols .col:last-child .list {
        padding-bottom: 100px;
      }
      .sun {
        --tint: light-dark(#fff3d1, #33290f);
        --c: var(--sun);
        --ct: #1d1b22;
      }
      .head {
        background: var(--c);
        color: var(--ct);
        padding: 0.8em 1.1em;
        min-height: 9.4em;
        display: flex;
        flex-direction: column;
        gap: 0.35em;
      }
      .head small {
        color: inherit;
      }
      .head .top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: baseline;
        gap: 0 10px;
      }
      .head h2,
      .head b {
        font-size: 1.9em;
        line-height: 1.05;
        overflow-wrap: anywhere;
      }
      .head b small {
        font-size: 0.55em;
      }
      .stars {
        display: flex;
        flex-wrap: wrap;
        gap: 0.15em;
      }
      .stars svg {
        width: 1.5em;
        height: 1.5em;
        stroke: currentColor;
        stroke-width: 1.6;
        fill: none;
      }
      .stars .on {
        fill: var(--sun);
        stroke: var(--sun);
      }
      .meter {
        height: 0.6em;
        border-radius: 1em;
        background: #0004;
        overflow: hidden;
      }
      .meter i {
        display: block;
        height: 100%;
        background: var(--sun);
      }
      .list {
        padding: 0.5em 1.1em 1.2em;
      }
      h3 {
        font-size: 0.95em;
        margin: 0.7em 0 0.2em;
      }
      .rest {
        font-size: 1.15em;
        padding: 0.3em 0;
      }
      .item {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 0.2em 0.8em;
        align-items: center;
        padding: 0.5em 0;
        border-top: 1px solid color-mix(in srgb, var(--ink) 16%, transparent);
      }
      .item:first-child {
        border-top: 0;
      }
      .item strong {
        font-weight: 600;
        font-size: 1.1em;
        line-height: 1.2;
        overflow-wrap: anywhere;
      }
      .item small {
        display: block;
      }
      .item button {
        min-height: max(44px, 2.7em);
        padding: 0.3em 1.1em;
        border-color: transparent;
        background: var(--c);
        color: var(--ct);
      }
      .item button:hover {
        box-shadow: 0 0 0 3px var(--ink);
      }
      .item .pick {
        background: var(--bg);
        color: var(--ink);
        border: 2px solid var(--c);
      }
      .item .pick[aria-pressed="true"] {
        background: var(--c);
        color: var(--ct);
      }
      .item .now {
        background: light-dark(#1d1b22, #f4f1ec);
        color: light-dark(#fff, #17181c);
      }
      .names {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5em;
        grid-column: 1 / -1;
      }
      .ok {
        color: var(--soft);
      }
      .ok strong {
        font-weight: 400;
        font-size: 1em;
      }
      .ok span {
        font-size: 0.85em;
      }
      .praise {
        background: var(--sun);
        color: #1d1b22;
        border-radius: 12px;
        padding: 0.6em 0.9em;
        margin-top: 0.7em;
      }
      .almost {
        grid-column: 1 / -1;
        background: var(--bg);
        border-radius: 10px;
        padding: 0.4em 0.7em;
      }
    `,
  ];
}
