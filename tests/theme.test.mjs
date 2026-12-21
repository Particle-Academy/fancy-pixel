/**
 * The badge's CHIP follows the host's theme; the Fancy BRAND MARK does not.
 *
 * The pixel renders in an open Shadow DOM so host CSS cannot hide it. Custom
 * properties are the one thing that crosses that boundary (`:host { all:
 * initial }` does not reset them), so the chip's surface and text read
 * `--fancy-pixel-bg` / `--fancy-pixel-fg`, which fall back to the kit's
 * `--fancy-surface-dark` / `--fancy-text-dark` and then to the exact colours the
 * chip always painted. The glyph, the beacon and the "Fancy" wordmark stay the
 * brand's literal colours (src/brand.colors.ts), so no host setting can make the
 * badge vanish: visibility is part of the verification contract.
 *
 * Run after `npm run build` (pretest does it): it reads the built ESM bundle.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

class El {
  constructor() {
    this.attributes = {};
    this.style = { cssText: "" };
    this.shadowRoot = null;
  }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
  }
  attachShadow({ mode }) {
    this.shadowRoot = { mode, innerHTML: "" };
    return this.shadowRoot;
  }
}
globalThis.document ??= { createElement: () => new El() };

const { createPixelHost } = await import("../dist/index.js");
const html = (style) => createPixelHost(style, "placed", "https://example.com/").shadowRoot.innerHTML;

const BG = "var(--fancy-pixel-bg, var(--fancy-surface-dark, rgba(17,17,27,0.92)))";
const FG = "var(--fancy-pixel-fg, var(--fancy-text-dark, #f5f5fa))";

test("the badge chip reads --fancy-pixel-* tokens, falling back to the kit's, then to its old colours", () => {
  const h = html("badge");
  assert.ok(h.includes(`background:${BG}`), "chip surface");
  assert.ok(h.includes(`color:${FG}`), "chip text");
});

test("the mark's chip reads the same surface token", () => {
  assert.ok(html("mark").includes(`background:${BG}`));
});

test("the brand mark stays the brand's literal colours in every style", () => {
  for (const style of ["badge", "mark", "beacon"]) {
    const h = html(style);
    assert.ok(h.includes("#7c5cff"), `${style}: violet`);
    assert.ok(h.includes("#22d3ee"), `${style}: cyan`);
    assert.ok(!/var\(--fancy-[a-z-]+,\s*#(7c5cff|22d3ee|a78bfa)/.test(h), `${style}: no brand colour behind a token`);
  }
  assert.ok(html("badge").includes("linear-gradient(135deg,#a78bfa,#22d3ee)"), "wordmark gradient");
  assert.equal((html("badge").match(/fill="#fff"/g) ?? []).length, 2, "glyph's particles");
});

// The alignment dashboard's Design card rules (collect.mjs scanColours).
const PALETTE = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const CLASS_RE = new RegExp(
  `(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border(?:-[trblxy])?|ring(?:-offset)?|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder)-(?:${PALETTE})-(?:50|[1-9]00|950)(?:\\/\\d{1,3})?(?![\\w-])`,
  "g",
);
const HEX_RE = /(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w])/g;

test("no source file outside brand.colors.ts paints a fixed colour", () => {
  const dir = join(import.meta.dirname, "..", "src");
  const found = readdirSync(dir)
    .filter((f) => /\.(tsx?|css)$/.test(f) && !/\.d\.ts$/.test(f) && !/\.colors\.ts$/.test(f))
    .flatMap((f) => {
      const t = readFileSync(join(dir, f), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1")
        .replace(/var\(\s*(--fancy-[a-z0-9-]+)\s*,[^)]*\)/g, "var($1)");
      return [...(t.match(CLASS_RE) ?? []), ...(t.match(HEX_RE) ?? [])].map((x) => `${f}: ${x}`);
    });
  assert.deepEqual(found, []);
});
