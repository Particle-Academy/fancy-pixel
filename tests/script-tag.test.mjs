import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";

test("tag generator pins a published version and hashes the fetched bytes", async () => {
  const { publishedScriptTag } = await import("../scripts/script-tag.mjs");
  const bytes = new TextEncoder().encode("/* published test fixture */");
  let requested;
  const tag = await publishedScriptTag("0.6.0", async url => {
    requested = url;
    return new Response(bytes, { status: 200 });
  });
  assert.equal(requested, "https://cdn.jsdelivr.net/npm/@particle-academy/fancy-pixel@0.6.0/dist/fancy-pixel.global.min.js");
  assert.ok(tag.includes(`integrity="sha384-${createHash("sha384").update(bytes).digest("base64")}"`));
  assert.ok(tag.includes('crossorigin="anonymous"'));
  assert.ok(tag.includes('@0.6.0/'));
});

test("tag generator refuses floating versions and failed downloads", async () => {
  const { publishedScriptTag } = await import("../scripts/script-tag.mjs");
  for (const version of ["latest", "^0.6.0", "0.6", "0.6.0\n", "0.6.0/../other"]) {
    await assert.rejects(() => publishedScriptTag(version, () => { throw new Error("must not fetch"); }), /fixed release version/);
  }
  await assert.rejects(() => publishedScriptTag("0.6.0", async () => new Response("missing", { status: 404 })), /HTTP 404/);
});
