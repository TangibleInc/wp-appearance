import { deriveLadder, isCompleteLadder, RUNGS } from './ladder';
import {
  LADDERS,
  NEUTRAL_ROLES,
  RADIUS_STEPS,
  TUI_DEFAULTS,
  TUI_LAYOUT_DEFAULTS,
} from './defaults';

/**
 * The draft theme is the stored theme's sparse shape, edited immutably.
 * Every write here keeps it sparse: a value reset to default is a key
 * REMOVED, and a branch with nothing left in it is pruned — which is
 * exactly what the PHP side stores, so what the panel shows as "no
 * override" and what the server would print agree.
 */

const isEmptyObject = (value) =>
  value !== null && typeof value === 'object' && Object.keys(value).length === 0;

/**
 * @param {Object}   theme
 * @param {string[]} path
 * @param {*}        value
 * @return {Object} a new theme with the value set
 */
export function setAt(theme, path, value) {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  const child = theme && typeof theme === 'object' ? theme[head] : undefined;
  return {
    ...(theme ?? {}),
    [head]: setAt(child && typeof child === 'object' ? child : {}, rest, value),
  };
}

/**
 * @param {Object}   theme
 * @param {string[]} path
 * @return {Object} a new theme without the key, empty ancestors pruned (never `version`)
 */
export function unsetAt(theme, path) {
  if (!theme || typeof theme !== 'object' || path.length === 0) return theme;
  const [head, ...rest] = path;
  if (!(head in theme)) return theme;

  const next = { ...theme };
  if (rest.length === 0) {
    delete next[head];
  } else {
    const child = unsetAt(theme[head], rest);
    if (isEmptyObject(child)) {
      delete next[head];
    } else {
      next[head] = child;
    }
  }
  return next;
}

/**
 * @param {Object}   theme
 * @param {string[]} path
 * @return {*} the value at the path, or undefined
 */
export function getAt(theme, path) {
  return path.reduce(
    (node, key) => (node === null || node === undefined ? undefined : node[key]),
    theme
  );
}

/**
 * The effective state of one ladder: what the panel shows and what the
 * contrast checks read. An untouched ladder is TUI's default in derived
 * mode; a stored one is whatever was stored, completed from the defaults
 * for any rung a hand-assembled custom ladder left out.
 *
 * @param {Object} theme
 * @param {string} name       primary | secondary | info | success | warning | danger
 * @param {Object} [defaults] TUI_DEFAULTS (injectable for tests)
 * @return {{mode:string, base:string, rungs:Record<string,string>, overridden:boolean}} the ladder as shown
 */
export function effectiveLadder(theme, name, defaults = TUI_DEFAULTS) {
  const stored = getAt(theme, ['colors', name]);
  const fallback = defaults.ladders[name];
  if (!stored) {
    return { mode: 'derived', base: fallback.base, rungs: fallback, overridden: false };
  }
  const rungs = { ...fallback, ...(stored.ladder ?? {}) };
  return {
    mode: stored.mode ?? 'derived',
    base: stored.base ?? rungs.base,
    rungs,
    overridden: true,
  };
}

/**
 * Set a ladder's base colour. Derived mode re-derives every rung; custom
 * mode moves only the base rung, since the others are the author's.
 *
 * @param {Object} theme
 * @param {string} name
 * @param {string} baseHex
 * @param {Object} [defaults] what an untouched ladder shows
 * @return {Object} the updated theme
 */
export function withLadderBase(theme, name, baseHex, defaults = TUI_DEFAULTS) {
  const current = effectiveLadder(theme, name, defaults);
  if (current.mode === 'custom') {
    return setAt(theme, ['colors', name], {
      mode: 'custom',
      base: baseHex,
      ladder: { ...current.rungs, base: baseHex },
    });
  }
  const ladder = deriveLadder(baseHex);
  if (!ladder) return theme;
  return setAt(theme, ['colors', name], { mode: 'derived', base: baseHex, ladder });
}

/**
 * Switch a ladder between derived and custom. Going custom starts from the
 * rungs currently showing (derived or default), so nothing jumps; going back
 * to derived re-derives from the base, or clears the override entirely when
 * no base was ever chosen.
 *
 * @param {Object}             theme
 * @param {string}             name
 * @param {'derived'|'custom'} mode
 * @param {Object}             [defaults] what an untouched ladder shows
 * @return {Object} the updated theme
 */
export function withLadderMode(theme, name, mode, defaults = TUI_DEFAULTS) {
  const current = effectiveLadder(theme, name, defaults);
  if (mode === current.mode) return theme;

  if (mode === 'custom') {
    // Only a base the author actually chose is recorded: seeding one from
    // the defaults would turn "back to derived" into "derive from the
    // default" instead of "clear the override", and the two differ the
    // next time TUI retunes its palette.
    const storedBase = getAt(theme, ['colors', name, 'base']);
    return setAt(theme, ['colors', name], {
      mode: 'custom',
      ...(storedBase ? { base: storedBase } : {}),
      ladder: { ...current.rungs },
    });
  }

  const storedBase = getAt(theme, ['colors', name, 'base']);
  if (!storedBase) {
    return unsetAt(theme, ['colors', name]);
  }
  const ladder = deriveLadder(storedBase);
  return setAt(theme, ['colors', name], { mode: 'derived', base: storedBase, ladder });
}

/**
 * Edit one rung. Only meaningful in custom mode — a derived ladder is a
 * function of its base — so the ladder is switched to custom first if need be.
 *
 * @param {Object} theme
 * @param {string} name
 * @param {string} rung
 * @param {string} hex
 * @param {Object} [defaults] what an untouched ladder shows
 * @return {Object} the updated theme
 */
export function withLadderRung(theme, name, rung, hex, defaults = TUI_DEFAULTS) {
  if (!RUNGS.includes(rung)) return theme;
  const custom = withLadderMode(theme, name, 'custom', defaults);
  const current = effectiveLadder(custom, name, defaults);
  return setAt(custom, ['colors', name], {
    mode: 'custom',
    base: rung === 'base' ? hex : current.base,
    ladder: { ...current.rungs, [rung]: hex },
  });
}

/**
 * @param {Object} theme
 * @param {string} name
 * @return {Object} the theme with the ladder back on TUI's default
 */
export function withoutLadder(theme, name) {
  return unsetAt(theme, ['colors', name]);
}

/**
 * @param {Object}      theme
 * @param {string}      role  a NEUTRAL_ROLES key
 * @param {string|null} hex   null resets to default
 * @return {Object} the updated theme
 */
export function withNeutral(theme, role, hex) {
  if (!NEUTRAL_ROLES.includes(role)) return theme;
  // Text on accents is the one neutral with a derived dark value; clearing
  // it has it derived again from the new one (see completeDark).
  const next = role === 'fg_on_accent' ? unsetAt(theme, ['colors_dark', 'neutral', role]) : theme;
  return hex === null
    ? unsetAt(next, ['colors', 'neutral', role])
    : setAt(next, ['colors', 'neutral', role], hex);
}

/**
 * @param {Object}      theme
 * @param {string|null} hex   null resets to default
 * @return {Object} the updated theme
 */
export function withFocusRing(theme, hex) {
  // The dark ring follows this one, so it is derived again.
  const next = unsetAt(theme, ['colors_dark', 'focus_ring']);
  return hex === null
    ? unsetAt(next, ['colors', 'focus_ring'])
    : setAt(next, ['colors', 'focus_ring'], hex);
}

/**
 * The effective colour map the contrast checks read: defaults with the
 * draft's overrides applied.
 *
 * @param {Object} theme
 * @param {Object} [defaults]
 * @return {{ladders:Object, neutral:Object, focus_ring:string}} the effective map
 */
export function effectiveColors(theme, defaults = TUI_DEFAULTS) {
  return {
    ladders: Object.fromEntries(
      LADDERS.map((name) => [name, effectiveLadder(theme, name, defaults).rungs])
    ),
    neutral: { ...defaults.neutral, ...(getAt(theme, ['colors', 'neutral']) ?? {}) },
    focus_ring: getAt(theme, ['colors', 'focus_ring']) ?? defaults.focus_ring,
  };
}

/**
 * Whether a stored ladder is well-formed enough to display without help.
 * Exposed for the panel's "this was stored by something else" guard.
 *
 * @param {Object} theme
 * @param {string} name
 * @return {boolean} whether the stored ladder has every rung
 */
export function hasCompleteStoredLadder(theme, name) {
  return isCompleteLadder(getAt(theme, ['colors', name, 'ladder']));
}

// ---------------------------------------------------------------------------
// Layout & Typography
// ---------------------------------------------------------------------------

/** The four single-number layout keys, in the panel's order. */
export const LAYOUT_NUMBERS = [
  'spacing_base',
  'base_font_size',
  'border_width',
  'border_width_bold',
];

export const RADIUS_PRESETS = ['squared', 'rounded', 'pill', 'custom'];

/**
 * TUI's radius scale is xs 2 / sm 4 / md 8 / lg 12 / xl 16: fixed ratios
 * to the medium step, which is what buttons and inputs use. "Rounded"
 * sets that one step and derives the rest at the same ratios, so the
 * scale keeps TUI's shape at any size.
 */
const RADIUS_RATIOS = { xs: 0.25, sm: 0.5, md: 1, lg: 1.5, xl: 2 };

/**
 * "Pill Shaped", as steps. A pill is a radius of at least half the
 * control's height, and TUI's controls are 32/40/48px tall — so 24px on
 * the medium step makes every one of them a true pill. NOT TUI's
 * `--tui-radius-full` (9999px): textareas, notices and cards read the
 * same medium step through their own tokens' fallbacks, and a 9999px
 * radius on a box taller than a line is a blob, not a pill. At 24px a
 * textarea or a card is simply well rounded. Chips read the small step
 * (16px pills at 32px tall); xs keeps the ratio.
 */
export const PILL_STEPS = { xs: 8, sm: 16, md: 24 };

/**
 * The effective layout: TUI's defaults with the draft applied, plus which
 * keys carry an override.
 *
 * @param {Object} theme
 * @param {Object} [defaults] TUI_LAYOUT_DEFAULTS (injectable for tests)
 * @return {{spacing_base:number, base_font_size:number, border_width:number, border_width_bold:number, radius_preset:string, radius:Record<string,number>, overridden:Record<string,boolean>}} the layout as shown
 */
export function effectiveLayout(theme, defaults = TUI_LAYOUT_DEFAULTS) {
  const stored = getAt(theme, ['layout']) ?? {};
  const radius = { ...defaults.radius, ...(stored.radius ?? {}) };
  return {
    spacing_base: stored.spacing_base ?? defaults.spacing_base,
    base_font_size: stored.base_font_size ?? defaults.base_font_size,
    border_width: stored.border_width ?? defaults.border_width,
    border_width_bold: stored.border_width_bold ?? defaults.border_width_bold,
    radius_preset: stored.radius_preset ?? 'rounded',
    radius,
    overridden: {
      spacing_base: 'spacing_base' in stored,
      base_font_size: 'base_font_size' in stored,
      border_width: 'border_width' in stored,
      border_width_bold: 'border_width_bold' in stored,
      radius: 'radius_preset' in stored || 'radius' in stored,
    },
  };
}

/**
 * @param {Object}      theme
 * @param {string}      key   a LAYOUT_NUMBERS key
 * @param {number|null} value px; null resets to default
 * @return {Object} the updated theme
 */
export function withLayoutNumber(theme, key, value) {
  if (!LAYOUT_NUMBERS.includes(key)) return theme;
  if (value === null) return unsetAt(theme, ['layout', key]);
  if (typeof value !== 'number' || !Number.isFinite(value)) return theme;
  return setAt(theme, ['layout', key], value);
}

/**
 * The radius steps a preset resolves to — the literal map PHP stores and
 * emits; the preset itself is recorded as intent so the panel can
 * re-derive.
 *
 * @param {string} preset squared | rounded | pill
 * @param {number} [md]   the medium step for `rounded`
 * @return {Record<string, number>|null} steps, or null for `custom` (author's own)
 */
export function radiusForPreset(preset, md = TUI_LAYOUT_DEFAULTS.radius.md) {
  switch (preset) {
    case 'squared':
      return Object.fromEntries(RADIUS_STEPS.map((step) => [step, 0]));
    case 'rounded':
      return Object.fromEntries(
        RADIUS_STEPS.map((step) => [step, Math.round(md * RADIUS_RATIOS[step] * 2) / 2])
      );
    case 'pill':
      // Controls go round; the large steps (lg, xl — panels, dialogs)
      // keep TUI's own values.
      return { ...PILL_STEPS };
    default:
      return null;
  }
}

/**
 * Choose a border style. `rounded` takes the medium step (the slider's
 * value); `custom` starts from whatever steps are showing so nothing
 * jumps.
 *
 * @param {Object} theme
 * @param {string} preset a RADIUS_PRESETS value
 * @param {number} [md]   for `rounded`
 * @return {Object} the updated theme
 */
export function withRadiusPreset(theme, preset, md) {
  if (!RADIUS_PRESETS.includes(preset)) return theme;
  const current = effectiveLayout(theme);
  // Rounded's medium step carries over only from Rounded itself. Coming
  // from Squared it would be 0 and from Pill 24 — "Rounded" with every
  // corner square, or a scale no one asked for — so any other origin
  // starts from TUI's own medium.
  const roundedMd =
    md ?? (current.radius_preset === 'rounded' ? current.radius.md : TUI_LAYOUT_DEFAULTS.radius.md);
  const radius = preset === 'custom' ? { ...current.radius } : radiusForPreset(preset, roundedMd);
  return setAt(theme, ['layout'], {
    ...(getAt(theme, ['layout']) ?? {}),
    radius_preset: preset,
    radius,
  });
}

/**
 * Edit one radius step. Only meaningful for `custom`, so the preset is
 * switched to it first if need be.
 *
 * @param {Object} theme
 * @param {string} step  a RADIUS_STEPS key
 * @param {number} value px
 * @return {Object} the updated theme
 */
export function withRadiusStep(theme, step, value) {
  if (!RADIUS_STEPS.includes(step) || typeof value !== 'number' || !Number.isFinite(value)) {
    return theme;
  }
  const custom = withRadiusPreset(theme, 'custom');
  return setAt(custom, ['layout', 'radius', step], value);
}

/**
 * @param {Object} theme
 * @return {Object} the theme with radius back on TUI's default
 */
export function withoutRadius(theme) {
  return unsetAt(unsetAt(theme, ['layout', 'radius_preset']), ['layout', 'radius']);
}
