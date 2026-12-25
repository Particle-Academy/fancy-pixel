# @particle-academy/fancy-pixel

[![Fancified](art/fancified.svg)](https://particle.academy)

**All-in-one Fancy Dev Kit embed.** A single `<script>` renders the verification
**badge** AND pipes the site's full interaction analytics to your host —
Google-Analytics-style, keyed by `site_key`. Vanilla TypeScript, rendered
inside an **open Shadow DOM** so the host page's CSS cannot hide it (visibility
is part of verification).

One embed delivers three things:

1. **Badge** — a "Powered by Fancy" chip / mark / beacon, host-CSS-proof.
2. **Verification beacon** — a `sendBeacon` liveness ping to `${endpoint}/pixel`
   on mount and every visibility change (proves the badge is really on-screen).
3. **Interaction analytics** — clicks, scroll depth, pointer heatmap, dwell, and
   embedded-agent activity streamed to `${endpoint}/collect` via the bundled
   [`@particle-academy/fancy-heuristics-js`](https://github.com/Particle-Academy/fancy-heuristics-js)
   collector.

The collector is **bundled** into every build (including the single IIFE global
embed) — there is no separate install. The only third-party-free dependency is a
sibling `@particle-academy` package. **No `endpoint` = badge only** (no beacon,
no collection, no network at all).

Three styles, two placement modes:

| Style    | Renders                                  |
| -------- | ---------------------------------------- |
| `badge`  | "Powered by Fancy" wordmark + glyph      |
| `mark`   | Logo glyph only                          |
| `beacon` | A small pulsing dot                      |

| Mode       | Placement                                |
| ---------- | ---------------------------------------- |
| `placed`   | Inline at a target selector/element      |
| `floating` | `position: fixed` bottom-right corner    |

Every style emits the same `data-fancy-badge` marker the Fancy Dev Kit showcase
scanner detects, plus a stable `data-fancy-pixel` handle and
`data-fancy-pixel-style`.

<!-- fancy-agents-note:start -->
> **For agents.** This package is listed on the Fancy MCP catalog server at
> `https://ui.particle.academy/mcp` (streamable HTTP, no API key; MCP id `fancy-ui`),
> with install commands and docs, alongside the rest of the kit. How an agent
> installs and uses this package is in [AGENTS.md](https://github.com/Particle-Academy/fancy-pixel/blob/main/AGENTS.md).
<!-- fancy-agents-note:end -->

## Install

```bash
npm install @particle-academy/fancy-pixel
```

## Embed via `<script>` (no build step)

A single tag both loads and auto-mounts, reading config from its own
`data-*` attributes. With an `endpoint`, this **one tag** mounts the badge, fires
the verification beacon, and starts streaming interaction analytics:

```html
<script
  src="https://cdn.jsdelivr.net/npm/@particle-academy/fancy-pixel@RELEASE_VERSION/dist/fancy-pixel.global.min.js"
  integrity="sha384-PUBLISHED_FILE_HASH"
  crossorigin="anonymous"
  data-style="badge"
  data-mode="floating"
  data-site="YOUR_SITE_KEY"
  data-endpoint="https://your-host/heuristics"
  data-consent="granted"
></script>
```

Attributes: `data-style` (`badge`|`mark`|`beacon`), `data-mode`
(`placed`|`floating`), `data-site`, `data-endpoint`, optional `data-target`
(selector, for `placed`), `data-href` (link target), `data-collect` and
`data-consent`.

**Consent is denied by default.** Without `data-consent="granted"` (or a later
`fancyPixelQ.push(["consent", { analytics: true }])`), the pixel renders the
badge and sends the liveness beacon but collects no analytics. Only write
`data-consent="granted"` when the visitor has agreed.

**Badge-only opt-out:** add `data-collect="false"` to render the badge and send
the liveness beacon but **not** stream interaction analytics:

```html
<script
  src="https://cdn.jsdelivr.net/npm/@particle-academy/fancy-pixel@RELEASE_VERSION/dist/fancy-pixel.global.min.js"
  integrity="sha384-PUBLISHED_FILE_HASH"
  crossorigin="anonymous"
  data-site="YOUR_SITE_KEY"
  data-endpoint="https://your-host/heuristics"
  data-collect="false"
></script>
```

Omit `data-endpoint` entirely for a pure badge with no network of any kind.

`RELEASE_VERSION` and `PUBLISHED_FILE_HASH` above are release-time slots, not
usable values. Pin one concrete published version and its actual bytes; never
use a floating version. From this repository, generate the complete real tag:

```sh
node scripts/script-tag.mjs X.Y.Z
```

Pass the fixed version you intend to deploy. The script fetches that published
file and prints its SHA-384 integrity and `crossorigin="anonymous"`; it never
hashes an unpublished local build. Download bounds can be configured with
`PIXEL_TAG_TIMEOUT_MS` and `PIXEL_TAG_MAX_BYTES`. Fill the final version and
integrity after release.

The global build also exposes `window.FancyPixel.mountPixel(...)` for manual
mounts.

## Programmatic usage

```ts
import { mountPixel } from "@particle-academy/fancy-pixel";

const pixel = mountPixel({
  style: "badge", // "badge" | "mark" | "beacon"
  mode: "floating", // "placed" | "floating"
  target: "#footer", // selector or Element (placed mode)
  siteKey: "YOUR_SITE_KEY",
  endpoint: "https://your-host/heuristics",
  collect: true, // default; set false for badge + beacon only
  consent: () => hasAnalyticsConsent(), // denied by default: nothing is collected without a grant
  href: "https://ui.particle.academy", // optional link target
});

// pixel.host      -> the host element (open shadow root + data markers)
// pixel.visible   -> current IntersectionObserver-confirmed visibility
// pixel.collector -> the live interaction collector (null when collect is off
//                    or no endpoint); started for you, stopped by destroy()
// pixel.destroy() -> stop the collector, tear down observers, remove the element
```

## Visibility + beacon

- An **IntersectionObserver** confirms the badge is genuinely on-screen — not
  `display:none`, off-screen, or 0-size.
- On first confirmed visibility a `fancy-pixel:shown` `CustomEvent` is
  dispatched on `document` (so hosts/agents can observe it).
- On mount **and** on every visibility change the pixel POSTs to
  `${endpoint}/pixel` via `navigator.sendBeacon` (falling back to
  `fetch(..., { keepalive: true })`):

  ```json
  {
    "siteKey": "YOUR_SITE_KEY",
    "style": "badge",
    "mode": "floating",
    "visible": true,
    "path": "/some/page",
    "ts": 1717600000000
  }
  ```

  If `endpoint` is omitted, no network request is made.

## Interaction analytics (all-in-one)

When mounted **with** an `endpoint` and `collect` left on (the default),
fancy-pixel also starts the bundled
[`@particle-academy/fancy-heuristics-js`](https://github.com/Particle-Academy/fancy-heuristics-js)
collector (0.4, wire format v2). It records named events — `ui.view` on every
page and single-page navigation (with the route and the page title as separate
fields), `ui.activate` resolved to the clicked control's handles and accessible
name, active time (`engage.time`), scroll milestones (`engage.scroll`) and
embedded-**agent** activity (`agent.act`, never a click) — and ships them to
`${endpoint}/collect` via `sendBeacon`, keyed by the same `siteKey`. Pointer
heatmap samples are only collected with `collectLevel: "research"`. The
server must be `particle-academy/fancy-heuristics` 0.6 or newer to store the
v2 fields. `destroy()` stops the collector (flushing any buffered events).

| Option | `data-*` | Meaning |
|---|---|---|
| `consent` | `data-consent` | **Denied by default.** `true`, `"granted"` or a callback returning `true` grants it. Otherwise (including leaving it out) the pixel shows the badge and sends the liveness beacon but collects nothing until `handle.setConsent(true)`; leaving it out logs one development-only warning. |
| `collectLevel` | `data-collect-level` | `"essential"`, `"analytics"` (default) or `"research"` (adds pointer samples). |
| `track` | — | Per-signal override: `{ pageview, dwell, click, scroll, pointer, agent }`. |
| `route` | — | `() => ({ name, pattern })` for the current location. |
| `redactPaths` | `data-redact-paths="false"` | Defaults to `true`. A function replaces the path rule; `false` disables redaction. Applies to the beacon and bundled collector. |
| `excludePaths` | `data-exclude-paths="/a/*, /b/*"` | Paths on which the badge remains visible but no requests are sent. Matching ignores case/trailing slashes and checks raw/decoded forms. `*` matches the rest; `/a/*` includes `/a`. |
| `labels` | `data-labels` | `"none"` records no accessible names. |

- **Opt out** with `collect: false` (programmatic) or `data-collect="false"`
  (script tag) to keep the badge + liveness beacon but skip analytics.
- **No endpoint = nothing collected.** A badge with no `endpoint` makes no
  network requests at all.
- **One pixel per site key.** Mounting again with the same `siteKey` (a
  direct tag plus a tag manager, say) returns the existing pixel, applies the
  new `consent`, and logs one console warning.

### Address privacy

The default rule replaces secret-looking path segments with `:token` in pixel
pings, every collector event and host route patterns. Referrer URLs also lose
credentials, query and fragment. Raw path comparisons still distinguish two
different token pages. A throwing custom rule drops the event or request and
never falls back to the original address.

Random codes made only of lower-case letters, or shorter than 12 characters,
look like ordinary names unless a telling word comes before them. Use
`excludePaths` for such addresses. Exclusions are checked at
every send after SPA navigation, including visibility pings and buffered retries.
They remain effective with `redactPaths: false`. Raw and decoded paths/patterns
are checked without regard to case or trailing slashes; `/a/*` covers `/a` too.
On later allowed pages, an excluded referrer keeps only its origin, for any host
and with any redaction option. Use
`Referrer-Policy: no-referrer` on sensitive pages, because browser Referer headers
on script loads, links and beacons are separate from the JSON body. The rule
does not inspect arbitrary titles or custom metadata.

The script-tag browser file has no optional agent-bus import. The npm build
keeps that optional integration.

### Command queue

Configure the pixel before its script has loaded, or from a tag manager that
cannot set `data-*` attributes:

```js
window.fancyPixelQ = window.fancyPixelQ || [];
fancyPixelQ.push(["init", { siteKey: "KEY", endpoint: "https://your.site/heuristics", consent: "denied" }]);
fancyPixelQ.push(["consent", { analytics: true }]); // when the visitor agrees
fancyPixelQ.push(["route", location.href]);          // after a navigation, if you want to signal it
```

Queued commands run when the bundle loads; later pushes run at once. A
repeated `init` for the same key reuses the mounted pixel, and a `route`
signal plus the pixel's own navigation detection count once.

The collector is compiled directly into `dist/fancy-pixel.global.min.js`, so the
single external-site embed carries everything — no second `<script>`, no extra
install.

## Human+ contract

This is a mostly-visual component, but it is **inhabitable**: it exposes a
stable handle (`data-fancy-pixel`), emits the `data-fancy-badge` marker for
server-side scanners, and dispatches `fancy-pixel:shown` so presence/coaching
layers can compose for free.

## License

MIT

---

## ⭐ Star Fancy Dev Kit

If this package is useful to you, a quick ⭐ on the repo really helps us build a better kit. Thank you!
