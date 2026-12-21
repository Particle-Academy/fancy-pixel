/**
 * The Fancy BRAND MARK's colours: data, never theme.
 *
 * The badge is a verification mark that renders inside other people's pages.
 * Its chip follows the host's theme (`--fancy-pixel-*`, then `--fancy-*`), but
 * the glyph, the beacon and the "Fancy" wordmark are the brand and stay these
 * exact colours, so no host setting can recolour the mark into its background:
 * visibility is part of the verification contract.
 *
 * `*.colors.ts` is the suffix the kit keeps literal by design, and the alignment
 * dashboard's Design card excludes it; tests/theme.test.mjs pins the rendered mark.
 */

/** The gradient's start: the glyph's square, the beacon's dot. */
export const BRAND_VIOLET = "#7c5cff";
/** The gradient's end, and the beacon's pulse. */
export const BRAND_CYAN = "#22d3ee";
/** The wordmark gradient's start, lighter so "Fancy" reads on the dark chip. */
export const BRAND_VIOLET_LIGHT = "#a78bfa";
/** The glyph's particles. */
export const BRAND_PARTICLE = "#fff";
