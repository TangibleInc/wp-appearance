/**
 * Colour maths for the Appearance panel, on top of @tangible/ui's own
 * conversions (`@tangible/ui/utils/color`, exported since 0.2.21).
 *
 * What stays local, and why:
 * - `parseHex`: TUI's `hexToRgba` answers HSVA, and the ladder and the
 *   contrast checks want RGB with the alpha channel kept separate.
 * - `oklchToRgbInGamut`: TUI converts; it does not clamp. A ladder rung
 *   is FOR its lightness and hue, so when a colour falls outside sRGB it
 *   is chroma that gives way.
 */
import {
  oklchToRgb as tuiOklchToRgb,
  rgbToHex,
  rgbToOklch as tuiRgbToOklch,
} from '@tangible/ui/utils/color';

const HEX_RE = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/**
 * @param {string} hex #rgb, #rgba, #rrggbb or #rrggbbaa
 * @return {{r:number,g:number,b:number,a:number}|null} channels in 0..1, or null when not hex
 */
export function parseHex(hex) {
  if (typeof hex !== 'string') return null;
  const match = HEX_RE.exec(hex.trim());
  if (!match) return null;
  let digits = match[1];
  if (digits.length <= 4) {
    digits = digits
      .split('')
      .map((d) => d + d)
      .join('');
  }
  const channel = (i) => parseInt(digits.slice(i, i + 2), 16) / 255;
  return {
    r: channel(0),
    g: channel(2),
    b: channel(4),
    a: digits.length === 8 ? channel(6) : 1,
  };
}

/**
 * @param {{r:number,g:number,b:number}} rgb channels in 0..1
 * @return {string} lowercase #rrggbb
 */
export function toHex({ r, g, b }) {
  const clamp = (c) => Math.min(1, Math.max(0, c));
  return rgbToHex({ r: clamp(r), g: clamp(g), b: clamp(b) }).toLowerCase();
}

/**
 * @param {{r:number,g:number,b:number}} rgb sRGB channels in 0..1
 * @return {{L:number,C:number,H:number}} OKLCH; H in degrees
 */
export function rgbToOklch(rgb) {
  const { l, c, h } = tuiRgbToOklch(rgb);
  return { L: l, C: c, H: h };
}

/**
 * OKLCH → sRGB, channels clamped to 0..1 by TUI. An out-of-gamut colour
 * therefore comes back CLIPPED — a different lightness and hue than asked
 * for — which is what `oklchToRgbInGamut` exists to avoid.
 *
 * @param {{L:number,C:number,H:number}} oklch
 * @return {{r:number,g:number,b:number}} sRGB channels in 0..1
 */
export function oklchToRgb({ L, C, H }) {
  return tuiOklchToRgb(L, C, H);
}

/**
 * Whether an OKLCH colour survives the trip to sRGB and back. TUI clamps
 * channels rather than reporting overflow, so the only tell that a colour
 * was outside the gamut is that it does not come back as itself.
 */
const EPSILON = 0.003;
function inGamut({ L, C, H }) {
  const back = rgbToOklch(oklchToRgb({ L, C, H }));
  return Math.abs(back.L - L) < EPSILON && Math.abs(back.C - C) < EPSILON;
}

/**
 * OKLCH → sRGB, reducing chroma until the colour fits — lightness and hue
 * are what a ladder rung is FOR, so they are kept and saturation gives way.
 *
 * @param {{L:number,C:number,H:number}} oklch
 * @return {{r:number,g:number,b:number}} sRGB channels within 0..1
 */
export function oklchToRgbInGamut({ L, C, H }) {
  const clampedL = Math.min(1, Math.max(0, L));
  if (inGamut({ L: clampedL, C, H })) return oklchToRgb({ L: clampedL, C, H });

  let lo = 0;
  let hi = C;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ L: clampedL, C: mid, H })) lo = mid;
    else hi = mid;
  }
  return oklchToRgb({ L: clampedL, C: lo, H });
}
