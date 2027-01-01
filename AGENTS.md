# Using fancy-pixel

`mountPixel` renders the badge and, with an endpoint, sends its visibility ping.
Collection keeps this maintenance line's existing default. Address privacy is on
for both the ping and the bundled collector without changing the wire format.

`redactPaths` defaults to true; false disables redaction and a function replaces
the path rule. If it throws or returns something other than a string, that event
is not sent. `excludePaths` lists addresses that send nothing, while the badge
still renders; `*` matches the rest. Exclusions are checked at each send after
navigation. Script tags accept `data-redact-paths="false"` and comma-separated
`data-exclude-paths="/private/*, /another/*"`.

The rule cannot recognize every secret: short codes and lower-case random codes
without a telling word can look ordinary. Exclude those pages and use
`Referrer-Policy: no-referrer`. Expire still-valid secret links collected before
upgrading. Existing server rows and backups are not changed by this browser SDK.

This line bundles fancy-heuristics-js 0.2.x to retain its consent and wire defaults.
An app using a newer collector should upgrade to current fancy-pixel instead.

`npm test` builds and tests the real ESM bundle. The shared address fixture must
contain all 87 rows; path rows drive the ping and URL rows drive the bundled
collector's actual referrer payload. No provider or remote service is called.
