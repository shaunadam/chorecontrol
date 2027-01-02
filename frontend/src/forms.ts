// What the setup pages share: looks, and the small pieces of a form.

import { css, html } from "lit";

/** Ask the page to show another of its screens. */
export function go(from: HTMLElement, path: string, replace = false): void {
  from.dispatchEvent(
    new CustomEvent("go", { detail: { path, replace }, bubbles: true, composed: true }),
  );
}

/** A whole number from a box, or NaN if it isn't one. */
export const whole = (event: Event) => {
  const text = (event.target as HTMLInputElement).value.trim();
  return /^\d+$/.test(text) ? Number(text) : NaN;
};

export const text = (event: Event) => (event.target as HTMLInputElement).value;

/** A list to choose one from. A value that isn't on offer is added, so it's never lost. */
export function choose<T>(
  label: string,
  value: T,
  options: [T, string][],
  change: (value: T) => void,
  other: (value: T) => string = String,
) {
  const all = options.some(([v]) => v === value)
    ? options
    : [...options, [value, other(value)] as [T, string]];
  return html`<select
    aria-label=${label}
    @change=${(e: Event) => change(all[(e.target as HTMLSelectElement).selectedIndex]![0])}
  >
    ${all.map(([v, words]) => html`<option ?selected=${v === value} .selected=${v === value}>${words}</option>`)}
  </select>`;
}

export function number(
  label: string,
  value: number,
  change: (value: number) => void,
  min = 1,
  max = 999,
) {
  return html`<input
    type="number"
    inputmode="numeric"
    aria-label=${label}
    min=${min}
    max=${max}
    .value=${Number.isNaN(value) ? "" : String(value)}
    @input=${(e: Event) => change(whole(e))}
  />`;
}

export const inRange = (n: number | null, min: number, max: number) =>
  n !== null && !Number.isNaN(n) && n >= min && n <= max;

export const PICTURES = [
  "bed",
  "silverware-fork-knife",
  "trash-can",
  "recycle",
  "broom",
  "vacuum",
  "washing-machine",
  "tshirt-crew",
  "paw",
  "cat",
  "dog-side",
  "fish",
  "flower",
  "leaf",
  "snowflake",
  "bathtub",
  "toothbrush",
  "book-open-variant",
  "pencil",
  "music",
  "car",
  "garage",
  "sofa",
  "toy-brick",
  "cart",
  "ice-cream",
  "movie-open",
  "gamepad-variant",
  "television",
  "weather-night",
  "pizza",
  "gift",
  "cash",
  "star",
].map((name) => `mdi:${name}`);

export function pictures(value: string | null, change: (icon: string | null) => void) {
  const all = value && !PICTURES.includes(value) ? [value, ...PICTURES] : PICTURES;
  return html`<div class="pictures" role="group" aria-label="Picture">
    <button type="button" aria-pressed=${!value} @click=${() => change(null)}>None</button>
    ${all.map(
      (icon) =>
        html`<button
          type="button"
          aria-label=${icon.replace("mdi:", "").replaceAll("-", " ")}
          aria-pressed=${icon === value}
          @click=${() => change(icon)}
        >
          <ha-icon .icon=${icon}></ha-icon>
        </button>`,
    )}
  </div>`;
}

export const page = css`
  :host {
    display: block;
    container-type: inline-size;
  }
  .page {
    max-width: 1080px;
    margin: 0 auto;
    padding: 8px 16px 120px;
  }
  .title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;
  }
  .title h2 {
    font-size: 24px;
    margin-right: auto;
  }
  h3 {
    font-size: 18px;
  }
  section {
    margin-bottom: 30px;
  }
  section > p {
    margin-bottom: 10px;
  }
  .solid,
  [aria-pressed="true"] {
    background: light-dark(#1d1b22, #f4f1ec);
    color: light-dark(#fff, #17181c);
    border-color: light-dark(#1d1b22, #f4f1ec);
  }
  .plain {
    background: none;
    border-color: transparent;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    padding: 12px 0;
    border-top: 1px solid var(--line);
  }
  .row > p {
    flex: 1 1 260px;
    overflow-wrap: anywhere;
  }
  .row > p small {
    display: block;
  }
  .btns,
  .line {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .line {
    margin-top: 12px;
  }
  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 30px;
    align-items: start;
  }
  fieldset {
    border: 0;
    margin: 0 0 24px;
    padding: 0;
  }
  legend,
  .label {
    display: block;
    font-weight: 600;
    font-size: 18px;
    margin-bottom: 8px;
    padding: 0;
  }
  input,
  select,
  textarea {
    font: inherit;
    font-size: 16px;
    color: inherit;
    background: var(--field);
    border: 2px solid var(--line);
    border-radius: 12px;
    min-height: 44px;
    padding: 6px 12px;
    max-width: 100%;
  }
  input.wide,
  textarea {
    width: 100%;
  }
  input[type="number"] {
    width: 92px;
  }
  input[type="checkbox"] {
    width: 22px;
    min-height: 22px;
    accent-color: #1668b8;
  }
  label.tick {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 44px;
  }
  .opts {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .opts button {
    text-align: left;
    padding: 10px 12px;
    line-height: 1.25;
  }
  .opts small {
    display: block;
    font-weight: 400;
    margin-top: 3px;
    color: inherit;
  }
  .pictures {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .pictures button {
    min-width: 46px;
    padding: 4px 8px;
  }
  .pictures ha-icon {
    margin: 0;
  }
  details {
    border-top: 1px solid var(--line);
    padding: 8px 0;
  }
  summary {
    cursor: pointer;
    font-weight: 600;
    min-height: 44px;
    padding-top: 8px;
  }
  summary small {
    display: block;
    font-weight: 400;
  }
  aside {
    background: var(--sun);
    color: #1d1b22;
    border-radius: 18px;
    padding: 18px;
    position: sticky;
    top: 12px;
  }
  aside small {
    color: #4b3c0c;
  }
  aside h3 {
    font-size: 20px;
    overflow-wrap: anywhere;
  }
  aside ol {
    list-style: none;
    margin: 12px 0;
    padding: 0;
  }
  aside li {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 6px 0;
    border-top: 1px solid #0003;
  }
  aside li span {
    text-align: right;
  }
  aside button {
    width: 100%;
    min-height: 52px;
    margin-top: 12px;
    background: #1d1b22;
    color: #fff;
    border-color: #1d1b22;
  }
  .empty {
    margin: 8px 0 20px;
  }
  @container (max-width: 820px) {
    form {
      display: block;
    }
    .opts {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    aside {
      position: static;
    }
  }
`;
