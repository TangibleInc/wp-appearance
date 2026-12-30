import tokens from '@tangible/ui/figma-tokens.json';
import { RUNGS } from './ladder';

/**
 * TUI's default token values, read from the installed @tangible/ui at build
 * time rather than copied into this package — a TUI release that retunes a
 * default changes what this panel shows as "default" the next time a plugin
 * is built, with no edit here.
 *
 * PHP never knows these: the stored theme is deltas only, and the panel is
 * the one place that has to show an effective value for a key nobody has
 * touched.
 */

export const LADDERS = ['primary', 'secondary', 'info', 'success', 'warning', 'danger'];

/** Neutral role keys in the stored shape, in the order the panel lays them out. */
export const NEUTRAL_ROLES = [
  'bg',
  'bg_surface',
  'bg_muted',
  'bg_elevated',
  'bg_inverted',
  'bg_overlay',
  'fg',
  'fg_secondary',
  'fg_muted',
  'fg_on_accent',
  'fg_inverted',
  'border',
  'divider',
];

function toHex8({ r, g, b, a }) {
  const byte = (c) =>
    Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${byte(r)}${byte(g)}${byte(b)}${a < 1 ? byte(a) : ''}`;
}

/**
 * Resolve every semantic variable's value in one mode to a hex string,
 * following aliases into the primitives collection.
 *
 * @param {'Light'|'Dark'} mode
 * @return {Record<string, string>} cssVar => hex
 */
function readValues(mode) {
  const byName = new Map();
  for (const collection of tokens.collections) {
    for (const variable of collection.variables) {
      byName.set(variable.name, variable);
    }
  }

  const resolve = (variable, depth = 0) => {
    if (!variable || depth > 8) return null;
    const value =
      variable.values[mode] ?? variable.values.Default ?? Object.values(variable.values)[0];
    if (!value) return null;
    if (value.hex) return value.hex.toLowerCase();
    if (value.alias) return resolve(byName.get(value.alias), depth + 1);
    if (typeof value.r === 'number') return toHex8(value);
    return null;
  };

  const out = {};
  for (const variable of byName.values()) {
    if (variable.cssVar && variable.type === 'COLOR') {
      const hex = resolve(variable);
      if (hex) out[variable.cssVar] = hex;
    }
  }
  return out;
}

/**
 * @param {Record<string, string>} values cssVar => hex
 * @return {{ladders:Object, neutral:Object, focus_ring:string}} the values in the stored theme's shape
 */
const inThemeShape = (values) => ({
  ladders: Object.fromEntries(
    LADDERS.map((name) => [
      name,
      Object.fromEntries(RUNGS.map((rung) => [rung, values[`--tui-theme-${name}-${rung}`]])),
    ])
  ),
  neutral: Object.fromEntries(
    NEUTRAL_ROLES.map((role) => [role, values[`--tui-color-${role.replace(/_/g, '-')}`]])
  ),
  focus_ring: values['--tui-focus-ring-color'],
});

const dark = readValues('Dark');

/**
 * The defaults in the stored theme's shape:
 * `{ ladders: {primary: {strongest…subtlest}}, neutral: {bg…divider}, focus_ring }`.
 */
export const TUI_DEFAULTS = inThemeShape(readValues('Light'));

/** The same for TUI's dark palette, plus the text colour each ladder's base carries. */
export const TUI_DARK_DEFAULTS = {
  ...inThemeShape(dark),
  on_base: Object.fromEntries(
    LADDERS.map((name) => [name, dark[`--tui-theme-${name}-on-base`]])
  ),
};

/** The @tangible/ui version the defaults were read from. */
export const TUI_VERSION = tokens.version;

/**
 * The scale defaults, from the same file's TUI/Scale collection, in the
 * stored theme's layout shape: pixel numbers.
 *
 * @return {Record<string, number>} cssVar => px
 */
function readScaleValues() {
  const out = {};
  for (const collection of tokens.collections) {
    for (const variable of collection.variables) {
      if (variable.cssVar && variable.type === 'FLOAT') {
        const value = variable.values.Default ?? Object.values(variable.values)[0];
        if (typeof value === 'number') out[variable.cssVar] = value;
      }
    }
  }
  return out;
}

const scale = readScaleValues();

export const RADIUS_STEPS = ['xs', 'sm', 'md', 'lg', 'xl'];

export const TUI_LAYOUT_DEFAULTS = {
  spacing_base: scale['--tui-spacing-base'],
  base_font_size: scale['--tui-typography-size'],
  border_width: scale['--tui-border-width'],
  border_width_bold: scale['--tui-border-width-bold'],
  radius: Object.fromEntries(RADIUS_STEPS.map((step) => [step, scale[`--tui-radius-${step}`]])),
};
