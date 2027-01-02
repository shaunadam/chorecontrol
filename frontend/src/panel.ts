// The ChoreControl page: which screen to show, and everything the screens share.

import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import "./chores";
import "./family";
import { Live, type Status } from "./live";
import "./rewards";
import { shared } from "./styles";
import "./today";
import type { Act, After, Board, Hass, Household, Me, Read, Result } from "./types";
import "./wall";
import type { Wall } from "./wall";
import { show } from "./words";

type View = "today" | "chores" | "rewards" | "family" | "wall" | "wall-rewards";

const PARENT: View[] = ["today", "chores", "rewards", "family", "wall", "wall-rewards"];
const SETUP: View[] = ["chores", "rewards", "family"];

const TOAST = 12_000;
const IDLE = 90_000;

interface Toast {
  words: string;
  undo?: number;
  offer?: { label: string; run: () => void }[];
}

void (async () => {
  const url = new URL("lexend.woff2", import.meta.url).href;
  const face = new FontFace("ChoreControl", `url("${url}")`, { weight: "100 900" });
  document.fonts.add(await face.load());
})().catch(() => {}); // the system font will do

@customElement("chorecontrol-panel")
export class Panel extends LitElement {
  @property({ type: Boolean }) narrow = false;
  @property({ attribute: false }) route?: { prefix: string; path: string };
  @state() private status: Status = "starting";
  @state() private board: Board | null = null;
  @state() private me: Me | null = null;
  @state() private house: Household | null = null;
  @state() private busy: ReadonlySet<string> = new Set();
  @state() private toast: Toast | null = null;
  @state() private party = 0;
  @state() private dark = false;
  @state() private noSidebar = false;
  private live?: Live;
  private asking = 0;
  private _hass?: Hass;
  private hide?: number;
  private idle?: number;

  /** Home Assistant hands over a new one on every state change in the house, so take
   * only what's needed from it rather than drawing everything again. */
  set hass(hass: Hass) {
    const fresh = hass.connection !== this._hass?.connection;
    this._hass = hass;
    this.dark = !!hass.themes?.darkMode;
    this.noSidebar = hass.dockedSidebar === "always_hidden";
    if (fresh && this.isConnected) this.listen();
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this._hass) this.listen();
    this.addEventListener("pointerdown", this.awake);
    this.addEventListener("keydown", this.awake);
    this.awake();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.live?.close();
    this.live = undefined;
    clearTimeout(this.hide);
    clearTimeout(this.idle);
    this.removeEventListener("pointerdown", this.awake);
    this.removeEventListener("keydown", this.awake);
  }

  private listen(): void {
    this.live?.close();
    this.live = new Live(this._hass!.connection, (status, update) => {
      this.status = status;
      if (update?.board) {
        this.board = update.board;
        this.me = update.me;
        if (this.setup) void this.fetch();
      }
      if (status === "stranger") this.board = this.me = null;
    });
  }

  /** The wall goes back to the chores by itself. */
  private awake = (): void => {
    clearTimeout(this.idle);
    this.idle = window.setTimeout(() => {
      if (this.me?.role !== "screen") return;
      if (this.view !== "chores") this.go("chores", true);
      this.renderRoot.querySelector<Wall>("chorecontrol-wall")?.rest();
      this.scrollTo({ top: 0 });
    }, IDLE);
  };

  private get view(): View {
    const view = this.path[0] as View;
    if (this.me?.role === "parent") return PARENT.includes(view) ? view : "today";
    return view === "rewards" ? "rewards" : "chores";
  }

  private get path(): string[] {
    return (this.route?.path ?? "").split("/").filter(Boolean);
  }

  /** Whether a page that changes the household is showing. */
  private get setup(): boolean {
    return this.me?.role === "parent" && SETUP.includes(this.view);
  }

  private go(path: string, replace = this.me?.role !== "parent"): void {
    const url = `${this.route?.prefix ?? "/chorecontrol"}/${path}`;
    if (replace) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace } }));
    this.scrollTo({ top: 0 });
  }

  protected willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("route") && this.setup && !this.house) void this.fetch();
  }

  /** Everything a parent can change, read again after every change. */
  private async fetch(): Promise<void> {
    const asking = ++this.asking;
    try {
      const house = await this.read<Household>("household");
      if (asking === this.asking) this.house = house;
    } catch {
      // The next update, or the next visit, asks again.
    }
  }

  private read: Read = (command, data = {}) =>
    this._hass!.connection.sendMessagePromise({ type: `chorecontrol/${command}`, ...data });

  private act: Act = async (command, data, say, after?: After) => {
    if (this.busy.has(command)) return false;
    this.busy = new Set([...this.busy, command]);
    try {
      const result = await this.read<Result>(command, data);
      if (this.setup) await this.fetch();
      await this.updateComplete; // the new board arrives just before the answer
      this.tell({
        words: after?.then?.() ?? say,
        undo: typeof result === "object" ? result?.action : undefined,
        offer: after?.offer?.map(({ label, run }) => ({ label, run: () => run(result) })),
      });
      return true;
    } catch (err) {
      const code = (err as { code?: string | number })?.code;
      const known = typeof code === "string" && "message" in (err as object);
      this.tell({
        words: known
          ? (err as { message: string }).message
          : "That didn't go through. Check it, and try again.",
      });
      return false;
    } finally {
      this.busy = new Set([...this.busy].filter((c) => c !== command));
    }
  };

  private tell(toast: Toast): void {
    this.toast = toast;
    this.fade();
  }

  private fade = (): void => {
    clearTimeout(this.hide);
    this.hide = window.setTimeout(() => (this.toast = null), TOAST);
  };

  private undo(action: number): void {
    void this.act("undo", { action_id: action }, "Undone").then((ok) => {
      if (ok) this.tell({ words: "Undone" });
    });
  }

  private celebrate = (): void => {
    this.party++;
  };

  render() {
    return html`<div
      class="all"
      style="color-scheme:${this.dark ? "dark" : "light"}"
      @go=${(e: CustomEvent<{ path: string; replace: boolean }>) =>
        this.go(e.detail.path, e.detail.replace)}
    >
      ${this.header()} ${this.body()}
      ${
        this.party && !matchMedia("(prefers-reduced-motion: reduce)").matches
          ? html`<div class="party p${this.party % 2}" aria-hidden="true">
              ${Array.from({ length: 14 }, (_, i) => html`<i style="--i:${i}">★</i>`)}
            </div>`
          : nothing
      }
      <div
        class="toast"
        role="status"
        @pointerenter=${() => clearTimeout(this.hide)}
        @pointerleave=${this.fade}
      >
        ${
          this.toast
            ? html`<div>
                <span>${this.toast.words}</span>
                ${this.toast.offer?.map(
                  ({ label, run }) => html`<button @click=${run}>${label}</button>`,
                )}
                ${
                  this.toast.undo
                    ? html`<button class="undo" @click=${() => this.undo(this.toast!.undo!)}>
                        Undo
                      </button>`
                    : nothing
                }
              </div>`
            : nothing
        }
      </div>
    </div>`;
  }

  private header() {
    const parent = this.me?.role === "parent";
    const waiting =
      (this.board?.chores_to_check?.length ?? 0) + (this.board?.rewards_to_ok?.length ?? 0);
    const wall = this.view === "wall" || this.view === "wall-rewards";
    const tab = (view: View, label: string) =>
      html`<button
        aria-current=${this.view === view ? "page" : nothing}
        @click=${() => this.go(view)}
      >
        ${label}
      </button>`;
    return html`<header>
      ${
        this.narrow || this.noSidebar
          ? html`<button
              class="menu"
              aria-label="Menu"
              @click=${() =>
                this.dispatchEvent(
                  new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }),
                )}
            >
              <svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
            </button>`
          : nothing
      }
      <h1>
        ${
          this.board
            ? show(this.board.today, { weekday: "long", day: "numeric", month: "long" })
            : "Chores"
        }
      </h1>
      ${
        this.board
          ? html`<nav aria-label="Screens">
              ${parent ? tab("today", waiting ? `Today (${waiting})` : "Today") : nothing}
              ${
                wall
                  ? [tab("wall", "Wall"), tab("wall-rewards", "Wall rewards")]
                  : [tab("chores", "Chores"), tab("rewards", "Rewards")]
              }
              ${parent && !wall ? tab("family", "Family") : nothing}
            </nav>`
          : nothing
      }
      ${
        this.status === "offline"
          ? html`<p class="lost" role="alert">
              Not connected. Trying again…${this.board ? " This may be out of date." : ""}
            </p>`
          : nothing
      }
    </header>`;
  }

  private body() {
    if (this.status === "stranger")
      return html`<div class="note">
        <h2>This login isn't in the family yet</h2>
        <p>
          Ask a parent to open <b>Settings &gt; Devices &amp; services &gt; ChoreControl</b> and add
          it, as a person or as a shared screen. This page will notice.
        </p>
      </div>`;
    const { board, me } = this;
    if (!board || !me) return html`<div class="note"><p>One moment…</p></div>`;
    if (this.setup)
      return html`<main ?inert=${this.status !== "online"}>${this.manage(board, me)}</main>`;
    const inside =
      this.view === "today"
        ? html`<chorecontrol-today
            .board=${board}
            .act=${this.act}
            .busy=${this.busy}
          ></chorecontrol-today>`
        : html`<chorecontrol-wall
            .board=${board}
            .me=${me}
            .act=${this.act}
            .busy=${this.busy}
            .tab=${this.view.endsWith("rewards") ? "rewards" : "chores"}
            @celebrate=${this.celebrate}
          ></chorecontrol-wall>`;
    return html`<main ?inert=${this.status !== "online"}>${inside}</main>`;
  }

  private manage(board: Board, me: Me) {
    const { house, act, read, busy } = this;
    if (!house) return html`<div class="note"><p>One moment…</p></div>`;
    const open = this.path[1] ?? "";
    if (this.view === "chores")
      return html`<chorecontrol-chores
        .board=${board}
        .house=${house}
        .act=${act}
        .read=${read}
        .busy=${busy}
        .open=${open}
      ></chorecontrol-chores>`;
    if (this.view === "rewards")
      return html`<chorecontrol-rewards
        .house=${house}
        .act=${act}
        .busy=${busy}
        .open=${open}
      ></chorecontrol-rewards>`;
    return html`<chorecontrol-family
      .board=${board}
      .house=${house}
      .me=${me}
      .act=${act}
      .read=${read}
      .busy=${busy}
    ></chorecontrol-family>`;
  }

  static styles = [
    shared,
    css`
      :host {
        display: block;
        height: calc(100dvh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      .all {
        min-height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--bg);
        color: var(--ink);
        font:
          16px/1.45 ChoreControl,
          system-ui,
          sans-serif;
      }
      header {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 10px;
        align-items: center;
        padding: 10px 16px;
      }
      h1 {
        font-size: clamp(22px, 2vw, 32px);
        line-height: 1.1;
        margin-right: auto;
      }
      nav {
        display: flex;
        gap: 6px;
      }
      @media (max-width: 480px) {
        nav {
          flex: 1 1 100%;
        }
        nav button {
          flex: 1 1 auto;
          padding: 6px 4px;
          font-size: 15px;
        }
      }
      nav [aria-current] {
        background: light-dark(#1d1b22, #f4f1ec);
        color: light-dark(#fff, #17181c);
        border-color: transparent;
      }
      .menu {
        border-color: transparent;
        padding: 6px;
        width: 44px;
      }
      .menu svg {
        display: block;
        width: 26px;
        margin: auto;
        stroke: currentColor;
        stroke-width: 2;
      }
      .lost {
        flex-basis: 100%;
        background: #1d1b22;
        color: #fff;
        border-radius: 12px;
        padding: 10px 16px;
        font-weight: 600;
      }
      main {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      main[inert] {
        opacity: 0.55;
      }
      .note {
        max-width: 560px;
        padding: 24px 16px;
      }
      .toast {
        position: fixed;
        z-index: 5;
        inset: auto 12px calc(18px + env(safe-area-inset-bottom, 0px));
        display: flex;
        justify-content: center;
        pointer-events: none;
      }
      .toast div {
        pointer-events: auto;
        background: #1d1b22;
        color: #fff;
        border: 2px solid #fff;
        border-radius: 16px;
        padding: 10px 12px 10px 20px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px 14px;
        align-items: center;
        font-size: 18px;
      }
      .toast button {
        background: #fff;
        color: #1d1b22;
        border-color: #fff;
      }
      .toast .undo {
        background: none;
        color: #fff;
      }
      .toast button:hover {
        box-shadow: 0 0 0 2px #fff;
      }
      .toast :focus-visible {
        outline-color: #fff;
      }
      .party {
        position: fixed;
        z-index: 4;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
      }
      .party i {
        position: absolute;
        left: calc(4% + var(--i) * 7%);
        bottom: -1.5em;
        font-style: normal;
        font-size: calc(36px + mod(var(--i) * 17px, 44px));
        color: var(--sun);
        -webkit-text-stroke: 2px #1d1b22;
        opacity: 0;
        animation: up0 1.8s ease-out calc(mod(var(--i) * 5, 9) * 60ms) 1;
      }
      .p1 i {
        animation-name: up1;
      }
      @keyframes up0 {
        from {
          opacity: 1;
        }
        to {
          transform: translateY(-85vh) rotate(200deg);
          opacity: 0;
        }
      }
      @keyframes up1 {
        from {
          opacity: 1;
        }
        to {
          transform: translateY(-85vh) rotate(200deg);
          opacity: 0;
        }
      }
    `,
  ];
}
