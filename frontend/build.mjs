// Bundles the screens into the integration, where Home Assistant serves them.
import { copyFile, mkdir } from "node:fs/promises";
import esbuild from "esbuild";

const out = "../custom_components/chorecontrol/frontend";
const font = "node_modules/@fontsource-variable/lexend";
await mkdir(out, { recursive: true });
await copyFile(`${font}/files/lexend-latin-wght-normal.woff2`, `${out}/lexend.woff2`);
await copyFile(`${font}/LICENSE`, `${out}/lexend-license.txt`);

const options = {
  entryPoints: { chorecontrol: "src/panel.ts", card: "src/card.ts" },
  outdir: out,
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  legalComments: "eof",
};
if (process.argv.includes("--watch")) await (await esbuild.context(options)).watch();
else await esbuild.build(options);
