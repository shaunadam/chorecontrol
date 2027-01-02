import { css } from "lit";

/** Colours and controls that every screen shares. */
export const shared = css`
  :host {
    --bg: light-dark(#fff, #17181c);
    --ink: light-dark(#1d1b22, #f4f1ec);
    --soft: light-dark(#5b5763, #bdb8c2);
    --line: light-dark(#d9d5de, #43414b);
    --field: light-dark(#fff, #24252b);
    --sun: #ffc83d;
  }
  * {
    box-sizing: border-box;
    min-width: 0;
  }
  h1,
  h2,
  h3,
  p,
  ul {
    margin: 0;
    padding: 0;
  }
  ul {
    list-style: none;
  }
  button,
  input {
    font: inherit;
    color: inherit;
  }
  button {
    cursor: pointer;
    border: 2px solid var(--line);
    background: var(--field);
    border-radius: 12px;
    min-height: 44px;
    min-width: 44px;
    padding: 6px 14px;
    font-weight: 600;
  }
  button:hover {
    border-color: currentColor;
  }
  button[disabled] {
    cursor: default;
    opacity: 0.6;
  }
  :focus-visible {
    outline: 3px solid #1668b8;
    outline-offset: 2px;
  }
  small {
    font-size: 0.82em;
    color: var(--soft);
  }
  ha-icon {
    --mdc-icon-size: 1.25em;
    vertical-align: middle;
    margin-top: -0.15em;
    margin-right: 0.35em;
  }
  .coral {
    --c: #c23d1a;
    --ct: #fff;
    --tint: light-dark(#ffe9e1, #351b13);
  }
  .blue {
    --c: #1562ab;
    --ct: #fff;
    --tint: light-dark(#e2f0fd, #12263a);
  }
  .green {
    --c: #1f7a3d;
    --ct: #fff;
    --tint: light-dark(#e3f5e6, #14301c);
  }
  .purple {
    --c: #7440b0;
    --ct: #fff;
    --tint: light-dark(#f1e8fb, #291a3b);
  }
  .teal {
    --c: #0b6b73;
    --ct: #fff;
    --tint: light-dark(#dff4f5, #0f2d30);
  }
  .pink {
    --c: #b3266b;
    --ct: #fff;
    --tint: light-dark(#fde6f0, #371527);
  }
`;
