import { completeDark } from './dark-theme';
import { LADDERS, TUI_DEFAULTS } from './defaults';
import { getAt, setAt, unsetAt } from './theme-draft';

/**
 * The colours the site's WordPress theme brings: the JS mirror of the PHP
 * package's ThemeColors. They are never part of the draft. They sit under it,
 * as what an untouched control shows, or over it when the site owner prefers
 * them (`prefer_theme_colors`).
 */

/**
 * @param {Object} theme
 * @return {boolean} whether the WordPress theme's colours win
 */
export const prefersThemeColors = (theme) => theme?.prefer_theme_colors === true;

/**
 * @param {Object}  theme
 * @param {boolean} prefer
 * @return {Object} the updated theme
 */
export function withThemeColorsPreferred(theme, prefer) {
  return prefer
    ? setAt(theme, ['prefer_theme_colors'], true)
    : unsetAt(theme, ['prefer_theme_colors']);
}

/**
 * What an untouched light colour shows: TUI's default, or the theme's.
 *
 * @param {Object|null} themeColors the boot object's `theme_colors`
 * @return {Object} TUI_DEFAULTS' shape
 */
export function defaultsWith(themeColors) {
  const colors = themeColors?.colors;
  if (!colors) return TUI_DEFAULTS;
  return {
    ladders: Object.fromEntries(
      LADDERS.map((name) => [name, colors[name]?.ladder ?? TUI_DEFAULTS.ladders[name]])
    ),
    neutral: { ...TUI_DEFAULTS.neutral, ...(colors.neutral ?? {}) },
    focus_ring: colors.focus_ring ?? TUI_DEFAULTS.focus_ring,
  };
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const mergeOver = (under = {}, over = {}) => {
  const out = { ...under };
  for (const [key, value] of Object.entries(over)) {
    out[key] = isObject(value) && isObject(under[key]) ? mergeOver(under[key], value) : value;
  }
  return out;
};

/**
 * The draft as the front end would show it once saved: its dark half filled
 * in and the WordPress theme's colours applied. The same rules as
 * ThemeColors::applyTo(), including that a ladder's light and dark halves
 * come from the same side.
 *
 * @param {Object}      draft
 * @param {Object|null} themeColors
 * @return {Object} a theme in the stored shape
 */
export function appliedTheme(draft, themeColors) {
  const own = completeDark(draft);
  if (!themeColors) return own;

  const [under, over] = prefersThemeColors(own) ? [own, themeColors] : [themeColors, own];
  const next = {
    ...own,
    colors: mergeOver(under.colors, over.colors),
    colors_dark: mergeOver(under.colors_dark, over.colors_dark),
  };
  for (const name of LADDERS) {
    if (getAt(over, ['colors', name]) && !getAt(over, ['colors_dark', name])) {
      delete next.colors_dark[name];
    }
  }
  return next;
}
