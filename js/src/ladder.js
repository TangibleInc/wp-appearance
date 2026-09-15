import { oklchToRgbInGamut, parseHex, rgbToOklch, toHex } from './color-math';

/** The seven rungs of a TUI theme ladder, darkest first — `--tui-theme-{name}-{rung}`. */
export const RUNGS = ['strongest', 'stronger', 'strong', 'base', 'soft', 'subtle', 'subtlest'];

/**
 * The ladder's shape, measured from TUI's own blue, green, red and yellow
 * palettes in OKLCH (tiers 900/700/600/500/200/50/25):
 *
 * - Shades sit at fixed LIGHTNESS OFFSETS below the base, and chroma falls
 *   away towards black — about half of the base's at the darkest rung.
 * - Tints converge on ABSOLUTE lightness (the 50 and 25 tiers land near
 *   L 0.89 and 0.94 whatever the hue), with chroma dropping to a fifth.
 *   `soft` is the one tint that still reads as the hue: an offset above the
 *   base at full chroma.
 *
 * Hue is held constant throughout. Out-of-gamut results give up chroma, not
 * lightness (see oklchToRgbInGamut).
 */
const SHAPE = {
  strongest: { dL: -0.28, chroma: 0.47, floor: 0.12 },
  stronger: { dL: -0.14, chroma: 0.75, floor: 0.2 },
  strong: { dL: -0.07, chroma: 0.87, floor: 0.26 },
  base: { dL: 0, chroma: 1 },
  soft: { dL: 0.18, chroma: 1, ceiling: 0.84 },
  subtle: { L: 0.89, chroma: 0.4 },
  subtlest: { L: 0.94, chroma: 0.22 },
};

/**
 * Derive the seven rungs from a base colour.
 *
 * @param {string} baseHex a hex colour
 * @return {Record<string, string>|null} rung => #rrggbb, or null when the base is not a hex colour
 */
export function deriveLadder(baseHex) {
  const rgb = parseHex(baseHex);
  if (!rgb) return null;

  const base = rgbToOklch(rgb);
  const ladder = {};

  for (const rung of RUNGS) {
    const shape = SHAPE[rung];
    let L;
    if (shape.L !== undefined) {
      // A tint that converges — but never darker than the rung below it
      // would leave a very light base with an inverted ladder.
      L = Math.max(shape.L, base.L + 0.04);
    } else {
      L = base.L + shape.dL;
      if (shape.floor !== undefined) L = Math.max(shape.floor, L);
      if (shape.ceiling !== undefined) L = Math.min(shape.ceiling, Math.max(base.L + 0.04, L));
    }
    L = Math.min(0.985, Math.max(0.05, L));

    ladder[rung] =
      rung === 'base'
        ? toHex(rgb)
        : toHex(oklchToRgbInGamut({ L, C: base.C * shape.chroma, H: base.H }));
  }

  return ladder;
}

/**
 * Whether a stored ladder carries every rung — a derived ladder always does;
 * a custom one may not if it was hand-assembled.
 *
 * @param {Record<string, string>|undefined} ladder
 * @return {boolean} whether every rung is present
 */
export function isCompleteLadder(ladder) {
  return Boolean(ladder) && RUNGS.every((rung) => typeof ladder[rung] === 'string');
}
