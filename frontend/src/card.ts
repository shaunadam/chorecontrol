// A card for any dashboard: what waits for a parent, and each kid's day.

import { LitElement, css, html, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";
import { Live, type Status } from "./live";
import { shared } from "./styles";
import type { Ask, Board, Hass, Item, Kid, Me, Result, Turn } from "./types";
import { approvedByYou, colorOf, list, nameOf, namesOf, points, when } from "./words";

interface Config {
  type: string;
  title?: string;
  /** Show only this kid, by name. */
  kid?: string;
  chores?: boolean;
  approvals?: boolean;
}

const SAID = 10_000;

@customElement("chorecontrol-card")
export class Card extends LitElement {
  @state() private config: Config = { type: "" };
  @state() private board: Board | null = null;
  @state() private me: Me | null = null;
  @state() private status: Status = "starting";
  @state() private dark = false;
  @state() private busy = false;
  @state() private said: { words: string; undo?: number } | null = null;
  private live?: Live;
  private hush?: number;
  private _hass?: Hass;

  static getStubConfig(): Omit<Config, "type"> {
    return {};
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "kid", selector: { text: {} } },
        { name: "chores", default: true, selector: { boolean: {} } },
        { name: "approvals", default: true, selector: { boolean: {} } },
      ],
      computeLabel: ({ name }: { name: string }) =>
        ({
          title: "Title",
          kid: "Only this kid (name)",
          chores: "List what's left to do",
          approvals: "Show parents what to approve",
        })[name],
    };
  }

  setConfig(config: Config): void {
    this.config = config;
  }

  getCardSize(): number {
    return 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  set hass(hass: Hass) {
    const fresh = hass.connection !== this._hass?.connection;
    this._hass = hass;
    this.dark = !!hass.themes?.darkMode;
    if (fresh && this.isConnected) this.listen();
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this._hass) this.listen();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.live?.close();
    this.live = undefined;
    clearTimeout(this.hush);
  }

  private listen(): void {
    this.live?.close();
    this.live = new Live(this._hass!.connection, (status, update) => {
      this.status = status;
      if (update?.board) [this.board, this.me] = [update.board, update.me];
      if (status === "stranger") this.board = this.me = null;
    });
  }

  private async act(command: string, data: Record<string, unknown>, words: string): Promise<void> {
    this.busy = true;
    try {
      const result = await this._hass!.connection.sendMessagePromise<Result>({
        type: `chorecontrol/${command}`,
        ...data,
      });
      const undo = command !== "undo" && typeof result === "object" ? result?.action : undefined;
      this.said = { words, undo };
    } catch (err) {
      const { code, message } = (err ?? {}) as { code?: unknown; message?: string };
      const known = typeof code === "string" && message;
      this.said = { words: known ? message : "That didn't go through. Try again." };
    } finally {
      this.busy = false;
      clearTimeout(this.hush);
      this.hush = window.setTimeout(() => (this.said = null), SAID);
    }
  }

  private open = (): void => {
    history.pushState(null, "", "/chorecontrol");
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  };

  render() {
    return html`<ha-card style="color-scheme:${this.dark ? "dark" : "light"}">
      <div class="top">
        <h2>${this.config.title || "Chores"}</h2>
        <button @click=${this.open}>Open</button>
      </div>
      ${this.body()}
      <div role="status">
        ${
          this.said
            ? html`<p class="said">
                ${this.said.words}
                ${
                  this.said.undo
                    ? html`<button
                        ?disabled=${this.busy}
                        @click=${() => this.act("undo", { action_id: this.said!.undo }, "Undone")}
                      >
                        Undo
                      </button>`
                    : nothing
                }
              </p>`
            : nothing
        }
      </div>
    </ha-card>`;
  }

  private body() {
    const { board, me, config } = this;
    if (this.status === "stranger")
      return html`<p>This login isn't in the family yet. A parent can add it under Family.</p>`;
    if (!board || !me) return html`<p>One moment…</p>`;
    const only = config.kid?.trim().toLowerCase();
    const kids = board.kids.filter((kid) => !only || kid.name.toLowerCase() === only);
    if (!kids.length)
      return html`<p>${only ? `There's no kid called ${config.kid}.` : "No kids yet."}</p>`;
    const mine = (ids: number[]) => ids.some((id) => kids.some((kid) => kid.id === id));
    const check = (board.chores_to_check ?? []).filter((turn) => mine(turn.kids));
    const asks = (board.rewards_to_ok ?? []).filter((ask) => mine([ask.kid_id]));
    return html`<div ?inert=${this.status !== "online"}>
      ${
        config.approvals !== false && check.length + asks.length
          ? html`<section class="wait" aria-label="Waiting for you">
              ${check.map((turn) => this.check(turn))} ${asks.map((ask) => this.ask(ask))}
              ${check.length > 1 ? this.all(check) : nothing}
            </section>`
          : nothing
      }
      ${kids.map((kid) => this.kid(kid))} ${only ? nothing : this.grabs()}
    </div>`;
  }

  private all(turns: Turn[]) {
    const turn_ids = turns.map((turn) => turn.turn_id);
    return html`<button
      class="solid"
      ?disabled=${this.busy}
      @click=${() => this.act("approve", { turn_ids }, `${turns.length} chores approved`)}
    >
      Approve all ${turns.length} chores
    </button>`;
  }

  private check(turn: Turn) {
    const who = namesOf(this.board!, turn.kids);
    return html`<div class="row">
      <p>
        <ha-icon icon="mdi:check-circle-outline"></ha-icon><strong>${who}: ${turn.name}</strong>
        <small>${points(turn.points)}${turn.kids.length > 1 ? " each" : ""}</small>
      </p>
      <button
        aria-label="Approve ${turn.name}, ${who}"
        ?disabled=${this.busy}
        @click=${() =>
          this.act("approve", { turn_ids: [turn.turn_id] }, `${turn.name} approved for ${who}`)}
      >
        Approve
      </button>
    </div>`;
  }

  private ask(ask: Ask) {
    const who = nameOf(this.board!, ask.kid_id);
    return html`<div class="row">
      <p>
        <ha-icon icon="mdi:gift"></ha-icon><strong>${who} would like: ${ask.name}</strong>
        <small>spends ${points(ask.cost)}</small>
      </p>
      <button
        aria-label="Approve ${ask.name}, ${who}"
        ?disabled=${this.busy}
        @click=${() =>
          this.act(
            "approve_rewards",
            { redemption_ids: [ask.redemption_id] },
            `${ask.name} approved for ${who}`,
          )}
      >
        Approve
      </button>
    </div>`;
  }

  private kid(kid: Kid) {
    const all = kid.total > 0 && kid.finished >= kid.total;
    return html`<section class="kid ${colorOf(this.board!, kid)}" aria-label=${kid.name}>
      <div class="name">
        <h3>${kid.name}</h3>
        <strong>${points(kid.points)}</strong>
      </div>
      ${
        kid.total
          ? html`<div class="bar" aria-hidden="true">
                <i style="width:${(100 * kid.finished) / kid.total}%"></i>
              </div>
              <small
                >${all ? "All done for today!" : `${kid.finished} of ${kid.total} done today`}</small
              >`
          : html`<small>Nothing to do today</small>`
      }
      ${this.config.chores === false ? nothing : kid.todo.map((item) => this.item(item, kid))}
    </section>`;
  }

  private item(item: Item, kid: Kid) {
    const { me, board } = this;
    const doers = item.doers.length ? item.doers : [kid.id];
    const may = me!.role !== "kid" || (doers.length === 1 && doers[0] === me!.member_id);
    const who = namesOf(board!, doers);
    const each = doers.length > 1 ? " each" : "";
    const words = !item.needs_approval
      ? `Nice one, ${who}! +${item.points}${each}`
      : me!.role === "parent"
        ? approvedByYou(who, item.points, each)
        : `Nice one, ${who}! +${item.points}${each} once a parent has seen it`;
    const { chore_id, period, slot } = item;
    const due = when(item, board!.today);
    return html`<div class="row">
      <p>
        ${item.icon ? html`<ha-icon .icon=${item.icon}></ha-icon>` : nothing}${item.name}
        ${due ? html`<small>${due}</small>` : nothing}
      </p>
      ${
        may
          ? html`<button
              aria-label="${item.name}: done by ${who}"
              ?disabled=${this.busy}
              @click=${() => this.act("done", { chore_id, period, slot, kids: doers }, words)}
            >
              Done
            </button>`
          : nothing
      }
    </div>`;
  }

  private grabs() {
    const items = this.board!.up_for_grabs;
    return items.length
      ? html`<p class="grabs"><strong>Up for grabs:</strong> ${list(items.map((i) => i.name))}</p>`
      : nothing;
  }

  static styles = [
    shared,
    css`
      :host {
        --ink: var(--primary-text-color);
        --soft: var(--secondary-text-color);
        --line: var(--divider-color);
        --field: transparent;
      }
      ha-card {
        padding: 16px;
        color: var(--ink);
      }
      .top,
      .name,
      .row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }
      h2 {
        font-size: 22px;
        font-weight: 600;
      }
      h3 {
        font-size: 18px;
      }
      section {
        margin-top: 16px;
      }
      .row {
        padding: 4px 0;
      }
      .row p {
        overflow-wrap: anywhere;
      }
      .row button {
        flex: none;
      }
      .wait {
        background: var(--sun);
        color: #1d1b22;
        border-radius: 14px;
        padding: 8px 14px 12px;
      }
      .wait small {
        display: block;
        color: #4b3c0c;
      }
      .wait button {
        border-color: #0005;
      }
      .wait .solid {
        width: 100%;
        margin-top: 6px;
        background: #1d1b22;
        color: #fff;
      }
      .bar {
        height: 8px;
        margin: 6px 0;
        border-radius: 4px;
        background: var(--line);
        overflow: hidden;
      }
      .bar i {
        display: block;
        height: 100%;
        background: var(--c);
      }
      .kid {
        border-left: 5px solid var(--c);
        padding-left: 12px;
      }
      .grabs,
      .said {
        margin-top: 16px;
      }
    `,
  ];
}

interface Picker {
  customCards?: { type: string; name: string; description: string; preview: boolean }[];
}
((window as Picker).customCards ??= []).push({
  type: "chorecontrol-card",
  name: "ChoreControl",
  description: "What needs approving, and each kid's chores and points.",
  preview: true,
});
