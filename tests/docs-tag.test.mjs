import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url));
const { version } = JSON.parse(read("package.json").toString("utf8"));
const integrity = `sha384-${createHash("sha384").update(read("dist/fancy-pixel.global.min.js")).digest("base64")}`;

// With entries under [Unreleased] the source is ahead of the published file, and
// the docs must keep naming the published one. The hash is held at a release.
const unreleased = /## \[Unreleased\]([\s\S]*?)\n## \[/.exec(read("CHANGELOG.md").toString("utf8"));
assert.ok(unreleased, "CHANGELOG.md has no [Unreleased] section");
const releasing = unreleased[1].trim() === "";

// A browser refuses a script whose hash is wrong, so a stale tag in the docs is
// a broken install for whoever copies it.
for (const name of ["README.md", "AGENTS.md"]) {
  test(`${name} install tags name this release and its real hash`, () => {
    const tags = read(name).toString("utf8").match(/<script\b[^>]*fancy-pixel\.global\.min\.js[^>]*>/g) ?? [];
    assert.ok(tags.length > 0, "no install tag found");
    for (const tag of tags) {
      assert.ok(tag.includes(`fancy-pixel@${version}/dist/`), "run: npm run build && node scripts/pin-docs.mjs");
      assert.match(tag, /integrity="sha384-[A-Za-z0-9+/]{64}"/);
      if (releasing) assert.ok(tag.includes(`integrity="${integrity}"`), "run: npm run build && node scripts/pin-docs.mjs");
      assert.ok(tag.includes('crossorigin="anonymous"'), "integrity needs crossorigin");
    }
  });
}
