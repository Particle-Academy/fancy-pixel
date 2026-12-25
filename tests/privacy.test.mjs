import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

class ElementStub {
  constructor() { this.children = []; this.attributes = {}; this.style = {}; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k] ?? null; }
  attachShadow() { return this.shadowRoot = { innerHTML: "" }; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(c => c !== this); }
}
const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
const beacons = [], collectors = [], observers = [];
const body = new ElementStub();
define("Element", ElementStub);
define("location", { pathname: "/reset-password/made-up-code", hostname: "example.com" });
define("document", { body, readyState: "complete", currentScript: null,
  createElement: () => new ElementStub(), querySelector: () => null, querySelectorAll: () => [],
  dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} });
define("CustomEvent", class { constructor(type, init) { this.type = type; this.detail = init?.detail; } });
define("IntersectionObserver", class { constructor(fn) { this.fn = fn; observers.push(this); } observe() {} disconnect() {} });
define("Blob", class { constructor(parts) { this.parts = parts; } });
define("navigator", { sendBeacon(url, blob) { beacons.push({ url, body: JSON.parse(blob.parts.join("")) }); return true; } });
define("fetch", undefined);
const { mountPixel, autoInit, __setCollectorFactory, sendPixelBeacon, createPixelCollector } = await import("../dist/index.js");
function reset(path = "/reset-password/made-up-code") {
  beacons.length = 0; collectors.length = 0; observers.length = 0; body.children.length = 0;
  location.pathname = path; document.currentScript = null; delete globalThis.__fancyPixel;
  __setCollectorFactory(options => { collectors.push(options); return { start() {}, stop() {}, flush() {}, view() {} }; });
}

test("default beacon redacts without needing analytics consent", () => {
  reset(); const h = mountPixel({ siteKey: "example", endpoint: "https://collector.example.com" });
  try {
    assert.ok(beacons.length > 0);
    assert.ok(beacons.every(b => b.body.path === "/reset-password/:token"));
    assert.ok(!JSON.stringify(beacons).includes("made-up-code"));
  } finally { h.destroy(); }
});

test("an excluded page mounts the badge but sends no beacon", () => {
  reset(); const h = mountPixel({ siteKey: "example", endpoint: "https://collector.example.com", excludePaths: ["/reset-password/*"] });
  try { assert.equal(body.children.length, 1); assert.equal(beacons.length, 0); }
  finally { h.destroy(); }
});

test("visibility beacons recheck exclusion after SPA navigation", () => {
  reset("/ordinary"); const h = mountPixel({ siteKey: "example", endpoint: "https://collector.example.com", excludePaths: ["/reset-password/*"] });
  try {
    const before = beacons.length;
    location.pathname = "/reset-password/second-code";
    observers[0].fn([{ isIntersecting: true, intersectionRatio: 1, boundingClientRect: { width: 100, height: 40 } }]);
    assert.equal(beacons.length, before);
  } finally { h.destroy(); }
});

test("options reach the bundled collector, and custom or false redaction also controls the beacon", () => {
  for (const policy of [false, () => "/private-path"]) {
    reset(); const excluded = ["/other/*"];
    const h = mountPixel({ siteKey: "example", endpoint: "https://collector.example.com", redactPaths: policy, excludePaths: excluded });
    try {
      assert.equal(collectors[0].redactPaths, policy);
      assert.deepEqual(collectors[0].excludePaths, excluded);
      assert.equal(beacons[0].body.path, policy === false ? "/reset-password/made-up-code" : "/private-path");
    } finally { h.destroy(); }
  }
});

test("a throwing beacon redactor drops the request and keeps the badge", () => {
  reset(); const h = mountPixel({ endpoint: "https://collector.example.com", redactPaths() { throw new Error("private policy"); } });
  try { assert.equal(body.children.length, 1); assert.equal(beacons.length, 0); }
  finally { h.destroy(); }
});

test("script attributes pass redaction and comma-separated exclusions", () => {
  reset("/private/one");
  document.currentScript = { dataset: { site: "example", endpoint: "https://collector.example.com", redactPaths: "false", excludePaths: "/private/*, /other/*" } };
  const h = autoInit();
  try { assert.ok(h); assert.equal(beacons.length, 0); assert.equal(collectors[0].redactPaths, false); assert.deepEqual(collectors[0].excludePaths, ["/private/*", "/other/*"]); }
  finally { h?.destroy(); }
});

test("the direct beacon API applies the same default privacy policy", () => {
  reset();
  sendPixelBeacon("https://collector.example.com", { siteKey: "example", style: "badge", mode: "floating", visible: false, path: location.pathname, ts: 0 });
  assert.equal(beacons[0].body.path, "/reset-password/:token");
});

test("encoded ASCII exclusion paths suppress the beacon", () => {
  reset("/%70rivate%2Fopaque-code");
  const h = mountPixel({ endpoint: "https://collector.example.com", excludePaths: ["/private/*"] });
  try { assert.equal(beacons.length, 0); }
  finally { h.destroy(); }
});

test("bundled collector retains only an excluded referrer's origin on an allowed page", () => {
  reset("/ordinary");
  document.referrer = "https://example.com/private/opaque-code";
  __setCollectorFactory(null);
  const c = createPixelCollector({ siteKey: "example", endpoint: "https://collector.example.com", consent: true,
    track: { agent: false }, excludePaths: ["/private/*"] });
  try {
    c.start(); c.flush();
    assert.ok(beacons.length > 0);
    assert.equal(beacons[0].body.context?.referrer, "https://example.com/");
    assert.ok(!JSON.stringify(beacons).includes("opaque-code"));
  } finally { c.stop(); document.referrer = ""; }
});

test("exclusion matching ignores case and trailing slash and covers wildcard roots", () => {
  reset("/PRIVATE/");
  const h = mountPixel({ endpoint: "https://collector.example.com", excludePaths: ["/private/*"] });
  try { assert.equal(beacons.length, 0); }
  finally { h.destroy(); }
});

test("built global has no dynamic import; npm bundle retains its optional agent bus", () => {
  const browser = readFileSync(new URL("../dist/fancy-pixel.global.min.js", import.meta.url), "utf8");
  assert.doesNotMatch(browser, /\bimport\s*\(/);
  assert.doesNotMatch(browser, /\brequire\s*\(/);
  const npm = readFileSync(new URL("../dist/index.js", import.meta.url), "utf8");
  assert.match(npm, /@particle-academy\/fancy-auto-common/);
  assert.match(npm, /\bimport\s*\(/);
});
