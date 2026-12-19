import { contrastRatio as tuiContrastRatio } from '@tangible/ui/utils/color/contrast';
import { parseHex } from './color-math';

/**
 * WCAG contrast ratio between two colours, 1..21 — TUI's, with one rule on
 * top: translucent colours cannot be judged without knowing what is behind
 * them, so anything with alpha below 1 (the overlay, say) answers null
 * rather than being measured as if opaque.
 *
 * @param {string} hexA
 * @param {string} hexB
 * @return {number|null} the ratio, or null when either colour cannot be judged
 */
export function contrastRatio(hexA, hexB) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b || a.a < 1 || b.a < 1) return null;
  const ratio = tuiContrastRatio(hexA, hexB);
  return Number.isNaN(ratio) ? null : ratio;
}

/** WCAG AA: body text 4.5, large text and non-text indicators 3. */
export const TEXT_MINIMUM = 4.5;
export const NON_TEXT_MINIMUM = 3;

/**
 * The pairs a site theme most often breaks. Each names two token paths in
 * the EFFECTIVE colour map ({ ladders: {primary: {base…}}, neutral: {…},
 * focus_ring }) and the minimum ratio they owe each other.
 *
 * Not exhaustive on purpose: a warning per pair the panel can point at, not
 * an audit. Every accent ladder's base is checked against the foreground
 * that sits on it, because that is the one pair every themed button has.
 */
export const CONTRAST_PAIRS = [
  ...['primary', 'secondary', 'info', 'success', 'warning', 'danger'].map((name) => ({
    id: `${name}-on-accent`,
    a: ['ladders', name, 'base'],
    b: ['neutral', 'fg_on_accent'],
    minimum: TEXT_MINIMUM,
  })),
  { id: 'fg-bg', a: ['neutral', 'fg'], b: ['neutral', 'bg'], minimum: TEXT_MINIMUM },
  {
    id: 'fg-bg-surface',
    a: ['neutral', 'fg'],
    b: ['neutral', 'bg_surface'],
    minimum: TEXT_MINIMUM,
  },
  { id: 'fg-muted-bg', a: ['neutral', 'fg_muted'], b: ['neutral', 'bg'], minimum: TEXT_MINIMUM },
  {
    id: 'fg-secondary-bg',
    a: ['neutral', 'fg_secondary'],
    b: ['neutral', 'bg'],
    minimum: TEXT_MINIMUM,
  },
  { id: 'focus-bg', a: ['focus_ring'], b: ['neutral', 'bg'], minimum: NON_TEXT_MINIMUM },
  {
    id: 'focus-bg-surface',
    a: ['focus_ring'],
    b: ['neutral', 'bg_surface'],
    minimum: NON_TEXT_MINIMUM,
  },
  // Not checked: border against the page. TUI's own default border is a
  // hairline at ~1.5:1 by design — it separates, it does not inform — and
  // a warning that fires on an untouched theme teaches people to ignore
  // the warnings that matter.
];

const read = (map, path) =>
  path.reduce((node, key) => (node === null || node === undefined ? node : node[key]), map);

/**
 * Which pairs fall short, with the measured ratio.
 *
 * @param {Object} effective the effective colour map (defaults with the draft's overrides applied)
 * @return {Array<{id:string, a:string[], b:string[], ratio:number, minimum:number}>} the failing pairs
 */
export function contrastFailures(effective) {
  const failures = [];
  for (const pair of CONTRAST_PAIRS) {
    const ratio = contrastRatio(read(effective, pair.a), read(effective, pair.b));
    if (ratio !== null && ratio < pair.minimum) {
      failures.push({ ...pair, ratio });
    }
  }
  return failures;
}
