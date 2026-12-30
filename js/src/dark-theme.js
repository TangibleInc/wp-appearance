import { oklchToRgbInGamut, parseHex, rgbToOklch, toHex } from './color-math';
import { contrastRatio, NON_TEXT_MINIMUM, TEXT_MINIMUM } from './contrast';
import { LADDERS, TUI_DARK_DEFAULTS } from './defaults';
import { RUNGS } from './ladder';
import { effectiveLadder, getAt, setAt, unsetAt } from './theme-draft';

/**
 * The dark half of a site theme, derived from the light half.
 *
 * TUI's dark mode has its own palette, so a brand colour set for light
 * needs a dark counterpart or dark mode falls back to TUI's blue. The site
 * owner picks one colour; `colors_dark` is worked out from it here and
 * stored on save, since PHP does no colour maths.
 *
 * Only what carries the brand is derived: the ladders, the text on them and
 * the focus ring. Surfaces, text and borders stay on TUI's dark values — a
 * light page colour says nothing about what the dark one should be.
 */

const SURFACE_ROLES = ['bg', 'bg_surface', 'bg_muted', 'bg_elevated'];
const SURFACES = SURFACE_ROLES.map((role) => TUI_DARK_DEFAULTS.neutral[role]);

/**
 * In dark mode TUI writes `fg-on-accent` on these two, and hovers them on
 * `soft`. The other ladders have a fixed `on-base` and hover on `strong`.
 */
const ON_ACCENT_LADDERS = ['primary', 'info'];

/**
 * The accents' shape, measured from TUI's dark palettes in OKLCH. It mirrors
 * the light one: the strong rungs, used as text, climb away from the base
 * towards white; the subtle ones, used as fills, converge near black.
 */
const ACCENT_SHAPE = {
  strongest: { dL: 0.22, chroma: 0.65 },
  stronger: { dL: 0.14, chroma: 0.85 },
  strong: { dL: 0.07, chroma: 1 },
  soft: { dL: -0.07, chroma: 0.95 },
  subtle: { L: 0.33, chroma: 0.6 },
  subtlest: { L: 0.26, chroma: 0.45 },
};

/**
 * Secondary drives neutral chrome, where `strongest` is text on a `subtle`
 * or `soft` fill, so its ends sit much further apart than an accent's.
 */
const SECONDARY_SHAPE = {
  strongest: { L: 0.97, chroma: 0.15 },
  stronger: { L: 0.93, chroma: 0.3 },
  strong: { L: 0.87, chroma: 0.5 },
  soft: { L: 0.45, chroma: 0.8 },
  subtle: { L: 0.37, chroma: 0.7 },
  subtlest: { L: 0.28, chroma: 0.5 },
};

const L_STEP = 0.005;
const L_MAX = 0.985;

const meets = (a, b, minimum) => (contrastRatio(a, b) ?? 0) >= minimum;
const clearsSurfaces = (hex, minimum) =>
  SURFACES.every((surface) => meets(hex, surface, minimum));

const at = ({ C, H }, L, chroma = 1) =>
  toHex(oklchToRgbInGamut({ L: Math.min(1, Math.max(0.05, L)), C: C * chroma, H }));

/**
 * The colour itself when it passes, or the same hue at the nearest lightness
 * that does.
 *
 * @param {string}   hex
 * @param {Function} passes (hex) => boolean
 * @return {string|null} #rrggbb, or null when no lightness passes
 */
function nearestPassing(hex, passes) {
  const rgb = parseHex(hex);
  const own = toHex(rgb);
  if (passes(own)) return own;

  const color = rgbToOklch(rgb);
  for (let step = 1; step * L_STEP < 1; step++) {
    for (const L of [color.L + step * L_STEP, color.L - step * L_STEP]) {
      if (L > 0 && L <= L_MAX) {
        const candidate = at(color, L);
        if (passes(candidate)) return candidate;
      }
    }
  }
  return null;
}

/**
 * Derive a dark ladder from the light base colour.
 *
 * The base is the brand colour unchanged whenever it is legible in dark:
 * 4.5:1 with the text on it, 3:1 against every dark surface. `strong` is
 * text, so it is lightened until it reads at 4.5:1 on those surfaces.
 *
 * @param {string} name     a LADDERS key
 * @param {string} baseHex  the light base
 * @param {string} [onBase] the text on the base in dark mode
 * @return {Record<string, string>|null} rung => #rrggbb, or null when the base is not a hex colour
 */
export function deriveDarkLadder(name, baseHex, onBase = TUI_DARK_DEFAULTS.on_base[name]) {
  if (!parseHex(baseHex)) return null;

  const shape = name === 'secondary' ? SECONDARY_SHAPE : ACCENT_SHAPE;
  const hoversOnSoft = ON_ACCENT_LADDERS.includes(name);

  const carriesText = (hex) => {
    if (!meets(hex, onBase, TEXT_MINIMUM)) return false;
    if (!hoversOnSoft) return true;
    const color = rgbToOklch(parseHex(hex));
    return meets(at(color, color.L + shape.soft.dL, shape.soft.chroma), onBase, TEXT_MINIMUM);
  };

  const baseRung =
    nearestPassing(baseHex, (hex) => carriesText(hex) && clearsSurfaces(hex, NON_TEXT_MINIMUM)) ??
    // Text of the owner's choosing can leave no lightness that does both.
    nearestPassing(baseHex, (hex) => clearsSurfaces(hex, NON_TEXT_MINIMUM));
  const base = rgbToOklch(parseHex(baseRung));

  let strongL = shape.strong.L ?? base.L + shape.strong.dL;
  while (
    strongL < L_MAX &&
    !clearsSurfaces(at(base, strongL, shape.strong.chroma), TEXT_MINIMUM)
  ) {
    strongL += L_STEP;
  }
  // Whatever `strong` had to climb, the two rungs above it climb too.
  const climbed = shape.strong.L === undefined ? strongL - base.L - shape.strong.dL : 0;

  const lightness = {
    strongest: shape.strongest.L ?? base.L + shape.strongest.dL + climbed,
    stronger: shape.stronger.L ?? base.L + shape.stronger.dL + climbed,
    strong: strongL,
    soft: shape.soft.L ?? base.L + shape.soft.dL,
    subtle: shape.subtle.L,
    subtlest: shape.subtlest.L,
  };

  return Object.fromEntries(
    RUNGS.map((rung) => {
      if (rung === 'base') return [rung, baseRung];
      const isText = ['strongest', 'stronger', 'strong'].includes(rung);
      const L = isText ? Math.max(base.L, Math.min(L_MAX, lightness[rung])) : lightness[rung];
      return [rung, at(base, L, shape[rung].chroma)];
    })
  );
}

/**
 * The theme with its dark half filled in: what the panel saves and previews.
 *
 * A derived dark ladder is a function of the light one, so it is always
 * worked out afresh, and goes when the light override goes. Its stored
 * `base` is the light base it came from. A `custom` dark ladder is somebody's
 * own and is never touched. The two single colours have no mode to tell
 * those apart, so a stored one is kept; editing its light value clears it
 * (see withNeutral and withFocusRing).
 *
 * @param {Object} theme
 * @return {Object} the completed theme
 */
export function completeDark(theme) {
  let next = theme;

  const lightOnAccent = getAt(theme, ['colors', 'neutral', 'fg_on_accent']);
  if (lightOnAccent && !getAt(theme, ['colors_dark', 'neutral', 'fg_on_accent'])) {
    next = setAt(next, ['colors_dark', 'neutral', 'fg_on_accent'], lightOnAccent);
  }
  const onAccent =
    getAt(next, ['colors_dark', 'neutral', 'fg_on_accent']) ??
    TUI_DARK_DEFAULTS.neutral.fg_on_accent;

  for (const name of LADDERS) {
    const path = ['colors_dark', name];
    const stored = getAt(theme, path);
    if (stored && stored.mode !== 'derived') continue;

    const light = effectiveLadder(theme, name);
    const ladder = light.overridden
      ? deriveDarkLadder(name, light.base, ON_ACCENT_LADDERS.includes(name) ? onAccent : undefined)
      : null;
    next = ladder
      ? setAt(next, path, { mode: 'derived', base: light.base, ladder })
      : unsetAt(next, path);
  }

  const lightRing = getAt(theme, ['colors', 'focus_ring']);
  if (parseHex(lightRing) && !getAt(theme, ['colors_dark', 'focus_ring'])) {
    const ring = nearestPassing(lightRing, (hex) => clearsSurfaces(hex, NON_TEXT_MINIMUM));
    next = setAt(next, ['colors_dark', 'focus_ring'], ring);
  }

  return next;
}

/**
 * Whether a theme has brand colours that dark mode doesn't know about: one
 * saved before the panel derived them, or written by something else.
 *
 * @param {Object} theme
 * @return {boolean} whether saving would add a dark colour
 */
export function lacksDark(theme) {
  const before = theme?.colors_dark ?? {};
  const after = completeDark(theme).colors_dark ?? {};
  return (
    LADDERS.some((name) => after[name] && !before[name]) ||
    Boolean(after.focus_ring && !before.focus_ring) ||
    Boolean(after.neutral?.fg_on_accent && !before.neutral?.fg_on_accent)
  );
}

/**
 * The dark counterpart of effectiveColors(): TUI's dark defaults with the
 * theme's dark half on top. It doesn't derive that half; see completeDark.
 *
 * @param {Object} theme
 * @return {{ladders:Object, neutral:Object, focus_ring:string}} the effective map
 */
export function effectiveDarkColors(theme) {
  const dark = theme?.colors_dark ?? {};
  return {
    ladders: Object.fromEntries(
      LADDERS.map((name) => [
        name,
        { ...TUI_DARK_DEFAULTS.ladders[name], ...(dark[name]?.ladder ?? {}) },
      ])
    ),
    neutral: { ...TUI_DARK_DEFAULTS.neutral, ...(dark.neutral ?? {}) },
    focus_ring: dark.focus_ring ?? TUI_DARK_DEFAULTS.focus_ring,
  };
}
