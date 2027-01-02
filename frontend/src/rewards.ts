// Every reward, and the form that makes one.

import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { choose, go, inRange, number, page, pictures, text } from "./forms";
import { shared } from "./styles";
import type { Act, FullReward, Household } from "./types";
import { days, points } from "./words";

type Draft = Omit<FullReward, "id" | "archived"> & { id: number | null };

const BLANK: Draft = {
  id: null,
  name: "",
  description: "",
  icon: null,
  cost: 20,
  cooldown_days: 0,
  max_per_kid: null,
  max_total: null,
  needs_approval: true,
};

const TEMPLATES: (Partial<Draft> & { name: string })[] = [
  { name: "Ice cream", icon: "mdi:ice-cream", cost: 30 },
  { name: "Pick the movie", icon: "mdi:movie-open", cost: 30, cooldown_days: 7 },
  { name: "30 minutes of screen time", icon: "mdi:television", cost: 20, cooldown_days: 1 },
  { name: "Stay up 30 minutes late", icon: "mdi:weather-night", cost: 40, cooldown_days: 7 },
  { name: "Choose dinner", icon: "mdi:pizza", cost: 40, cooldown_days: 7 },
  { name: "$5", icon: "mdi:cash", cost: 100 },
  { name: "A day out of your choice", icon: "mdi:star", cost: 300 },
];

@customElement("chorecontrol-rewards")
export class Rewards extends LitElement {
  @property({ attribute: false }) house!: Household;
  @property({ attribute: false }) act!: Act;
  @property({ attribute: false }) busy!: ReadonlySet<string>;
  @property() open = "";
  @state() private draft: Draft | null = null;
  @state() private tried = false;

  willUpdate(changed: Map<string, unknown>): void {
    if (!changed.has("open")) return;
    this.tried = false;
    const reward = this.house.rewards.find((r) => String(r.id) === this.open);
    this.draft = reward ? { ...reward } : this.open === "new" ? { ...BLANK } : null;
  }

  private set(change: Partial<Draft>): void {
    this.draft = { ...this.draft!, ...change };
  }

  private limits(r: Draft | FullReward): string[] {
    return [
      r.cooldown_days ? `each kid once every ${days(r.cooldown_days)}` : "",
      r.max_per_kid ? `${r.max_per_kid} per kid` : "",
      r.max_total ? `${r.max_total} in all` : "",
      r.needs_approval ? "" : "no need to ask",
    ].filter(Boolean);
  }

  render() {
    return html`<div class="page">${this.draft ? this.form(this.draft) : this.all()}</div>`;
  }

  private all() {
    const order = (a: FullReward, b: FullReward) => a.cost - b.cost || a.name.localeCompare(b.name);
    const live = this.house.rewards.filter((r) => !r.archived).sort(order);
    const gone = this.house.rewards.filter((r) => r.archived).sort(order);
    return html`<div class="title">
        <h2>Rewards</h2>
        <button class="solid" @click=${() => go(this, "rewards/new")}>New reward</button>
      </div>
      ${
        live.length
          ? live.map((r) => this.row(r))
          : html`<p class="empty">
              No rewards yet. They're what the points are for, so a few small ones and one big one
              is a good start.
            </p>`
      }
      ${
        gone.length
          ? html`<details>
              <summary>Deleted (${gone.length})</summary>
              ${gone.map(
                (r) =>
                  html`<div class="row">
                    <p><strong>${r.name}</strong></p>
                    <button
                      aria-label="Bring back ${r.name}"
                      @click=${() =>
                        this.act(
                          "archive_reward",
                          { reward_id: r.id, archived: false },
                          `${r.name} is back`,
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

  private row(r: FullReward) {
    const remove = () =>
      this.act("archive_reward", { reward_id: r.id }, `${r.name} deleted`, {
        offer: [
          {
            label: "Undo",
            run: () =>
              void this.act("archive_reward", { reward_id: r.id, archived: false }, "Undone"),
          },
        ],
      });
    return html`<div class="row">
      <p>
        <strong>${r.icon ? html`<ha-icon .icon=${r.icon}></ha-icon>` : nothing}${r.name}</strong>
        <small>${[points(r.cost), ...this.limits(r)].join(" · ")}</small>
      </p>
      <div class="btns">
        <button aria-label="Edit ${r.name}" @click=${() => go(this, `rewards/${r.id}`)}>
          Edit
        </button>
        <button aria-label="Delete ${r.name}" @click=${remove}>Delete</button>
      </div>
    </div>`;
  }

  private problem(d: Draft): string {
    if (!d.name.trim()) return "Give it a name to save it.";
    return inRange(d.cost, 0, 9999) ? "" : "The cost can be 0 to 9999.";
  }

  private form(d: Draft) {
    const some = (n: number | null) => `${n}`;
    const upTo = [1, 2, 3, 5, 10].map((n) => [n, `${n}`] as [number | null, string]);
    return html`<div class="title">
        <h2>${d.id ? "Edit reward" : "New reward"}</h2>
        <button @click=${() => go(this, "rewards", true)}>Cancel</button>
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
                          @click=${() => (this.draft = { ...BLANK, ...t })}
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
              placeholder="Ice cream"
              .value=${d.name}
              @input=${(e: Event) => this.set({ name: text(e) })}
            />
          </fieldset>
          <fieldset>
            <legend>Costs</legend>
            <div class="btns">
              ${[20, 50, 100].map(
                (n) =>
                  html`<button
                    type="button"
                    aria-pressed=${d.cost === n}
                    @click=${() => this.set({ cost: n })}
                  >
                    ${n}
                  </button>`,
              )}
              ${number("Cost", d.cost, (cost) => this.set({ cost }), 0, 9999)} points
            </div>
          </fieldset>
          <details>
            <summary>
              More options
              <small>${this.limits(d).join(" · ") || "no limits · a parent says yes"}</small>
            </summary>
            <div class="line">
              A parent says yes first
              ${choose(
                "A parent says yes first",
                d.needs_approval,
                [
                  [true, "yes"],
                  [false, "no, they can just have it"],
                ],
                (needs_approval) => this.set({ needs_approval }),
              )}
            </div>
            <div class="line">
              Each kid can have it
              ${choose(
                "How often",
                d.cooldown_days,
                [
                  [0, "as often as they like"],
                  [1, "once a day"],
                  [7, "once a week"],
                  [14, "once every 2 weeks"],
                  [30, "once every 30 days"],
                ],
                (cooldown_days) => this.set({ cooldown_days }),
                (n) => `once every ${days(n)}`,
              )}
            </div>
            <div class="line">
              Most per kid, ever
              ${choose<number | null>(
                "Most per kid",
                d.max_per_kid,
                [[null, "no limit"], ...upTo],
                (max_per_kid) => this.set({ max_per_kid }),
                some,
              )}
            </div>
            <div class="line">
              Most in all
              ${choose<number | null>(
                "Most in all",
                d.max_total,
                [[null, "no limit"], ...upTo],
                (max_total) => this.set({ max_total }),
                some,
              )}
            </div>
            <div class="line">
              <label class="label" for="about">Notes for the kids</label>
              <textarea
                id="about"
                rows="2"
                maxlength="300"
                .value=${d.description}
                @input=${(e: Event) => this.set({ description: text(e) })}
              ></textarea>
            </div>
            <p class="label line">Picture</p>
            ${pictures(d.icon, (icon) => this.set({ icon }))}
          </details>
        </div>
        <aside aria-label="What this will be">
          <h3>${d.name.trim() || "This reward"}</h3>
          <p>
            ${[inRange(d.cost, 0, 9999) ? points(d.cost) : "", ...this.limits(d)].filter(Boolean).join(" · ")}
          </p>
          ${d.id ? html`<p><small>Anything already asked for keeps its old price.</small></p>` : nothing}
          <button ?disabled=${this.busy.has("save_reward")}>
            ${d.id ? "Save changes" : "Save reward"}
          </button>
          <p role="alert"><small>${this.tried ? this.problem(d) : ""}</small></p>
        </aside>
      </form>`;
  }

  private async save(): Promise<void> {
    const d = this.draft!;
    this.tried = true;
    if (this.problem(d)) return;
    const ok = await this.act(
      "save_reward",
      {
        ...(d.id ? { reward_id: d.id } : {}),
        name: d.name.trim(),
        description: d.description.trim(),
        icon: d.icon,
        cost: d.cost,
        cooldown_days: d.cooldown_days,
        max_per_kid: d.max_per_kid,
        max_total: d.max_total,
        needs_approval: d.needs_approval,
      },
      d.id ? `${d.name.trim()} saved` : `${d.name.trim()} added`,
      d.id ? undefined : { offer: [{ label: "Add another", run: () => go(this, "rewards/new") }] },
    );
    if (ok) go(this, "rewards", true);
  }

  static styles = [shared, page];
}
