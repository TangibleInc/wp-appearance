import { effectiveDarkColors } from './dark-theme';
import { LADDERS, NEUTRAL_ROLES } from './defaults';
import { RUNGS } from './ladder';
import { effectiveColors, getAt } from './theme-draft';

/**
 * A colour we are willing to print into a stylesheet — the JS mirror of
 * Appearance::COLOR_PATTERN. The draft is seeded from the stored option,
 * which anything able to call update_option() can write, so like the PHP
 * emitter this re-checks at the print boundary rather than trusting it.
 */
const COLOR_PATTERN =
  /^(?:#[0-9a-f]{3}(?:[0-9a-f]{1,5})?|(?:rgba?|hsla?|oklch|oklab|hwb|lab|lch)\([0-9a-z .,%/+-]+\)|transparent)$/i;

export const isPrintableColor = (value) => typeof value === 'string' && COLOR_PATTERN.test(value);

/**
 * The draft theme as the token map the preview frame applies — the JS
 * mirror of CssEmitter's mapping, with one difference of intent: the
 * emitter prints DELTAS, this prints EVERYTHING the panel edits, at its
 * effective value.
 *
 * That is not redundancy. The preview lives in wp-admin, where the
 * plugins' admin theme remaps TUI's tokens to WordPress chrome at
 * `.wp-admin .tui-interface` (0,2,0) and the front-end emitter never
 * fires. Only a complete set of values shows TUI's defaults rather than
 * WordPress's blue where the draft is silent.
 *
 * @param {Object}         draft    the draft theme, as the front end would get it (see appliedTheme)
 * @param {'light'|'dark'} [scheme]
 * @return {Record<string, string>} CSS custom property => value
 */
export function previewStyle(draft, scheme = 'light') {
  const colors = scheme === 'dark' ? effectiveDarkColors(draft) : effectiveColors(draft);
  const style = {};

  // Anything failing the grammar is dropped, not printed — the emitter's
  // rule. The frame then shows TUI's own value for that token, which is
  // also what the front end would.
  const put = (property, value) => {
    if (isPrintableColor(value)) style[property] = value;
  };

  for (const name of LADDERS) {
    for (const rung of RUNGS) {
      put(`--tui-theme-${name}-${rung}`, colors.ladders[name][rung]);
    }
  }
  for (const role of NEUTRAL_ROLES) {
    put(`--tui-color-${role.replace(/_/g, '-')}`, colors.neutral[role]);
  }
  put('--tui-focus-ring-color', colors.focus_ring);

  // Layout is deltas only, like the emitter: the panel has no defaults for
  // it to show, and TUI's own values are already in force in the frame.
  const layout = getAt(draft, ['layout']) ?? {};
  const px = (value) => (typeof value === 'number' && Number.isFinite(value) ? `${value}px` : null);

  const spacing = px(layout.spacing_base);
  if (spacing) style['--tui-spacing-base'] = spacing;
  const fontSize = px(layout.base_font_size);
  if (fontSize) style['--tui-typography-size-multiplier'] = `calc(${fontSize} / 16)`;
  const border = px(layout.border_width);
  if (border) style['--tui-border-width'] = border;
  const borderBold = px(layout.border_width_bold);
  if (borderBold) style['--tui-border-width-bold'] = borderBold;
  for (const [step, value] of Object.entries(layout.radius ?? {})) {
    const radius = px(value);
    if (radius) style[`--tui-radius-${step}`] = radius;
  }

  return style;
}

/**
 * The token map as a stylesheet scoped to the preview frame.
 *
 * Not an inline style on the frame, though that was the first draft: the
 * plugins' markup carries its own `.tui-interface` roots, and TUI
 * declares every colour role on each of them at zero specificity — a
 * declaration ON an element beats a value inherited from its parent, so
 * an inline style on the frame lost to TUI's defaults one level down.
 * The front-end emitter never had the problem because its rule matches
 * every interface. This does the same, and the id keeps it above the
 * admin theme's `.wp-admin .tui-interface` (0,2,0) as well.
 *
 * @param {Object}         draft    the draft theme, as the front end would get it (see appliedTheme)
 * @param {string}         frameId  the frame element's id
 * @param {'light'|'dark'} [scheme]
 * @return {string} CSS
 */
export function previewCss(draft, frameId, scheme = 'light') {
  if (!/^[A-Za-z][\w:-]*$/.test(frameId)) {
    throw new Error(`Preview frame id "${frameId}" is not a usable selector`);
  }
  const selector = `#${frameId.replace(/:/g, '\\:')}`;
  const declarations = Object.entries(previewStyle(draft, scheme))
    .map(([property, value]) => `  ${property}: ${value};`)
    .join('\n');

  return `${selector}, ${selector} .tui-interface {\n${declarations}\n}`;
}
