// Write this release's version and browser-file hash into every install tag in
// the docs. Run `npm run build`, then this, after changing the version or the
// source. tests/docs-tag.test.mjs fails when it was forgotten.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const { version } = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const file = readFileSync(new URL("dist/fancy-pixel.global.min.js", root));
const integrity = `sha384-${createHash("sha384").update(file).digest("base64")}`;
const TAG = /(fancy-pixel@)[^/"\s]+(\/dist\/fancy-pixel\.global\.min\.js"\s+integrity=")[^"]*(")/g;

for (const name of ["README.md", "AGENTS.md"]) {
  const url = new URL(name, root);
  let tags = 0;
  const text = readFileSync(url, "utf8").replace(TAG, (_, before, middle, after) => {
    tags += 1;
    return `${before}${version}${middle}${integrity}${after}`;
  });
  if (tags === 0) throw new Error(`${name} has no install tag to pin.`);
  writeFileSync(url, text);
  console.log(`${name}: ${tags} tag(s) pinned to ${version}`);
}
