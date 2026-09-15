import { __, _x } from '@wordpress/i18n';

/**
 * The text domain every string in this package loads under — the PHP
 * package's, set by AppearancePage via wp_set_script_translations()
 * whichever plugin's build serves the page. Spelled as a literal at each
 * call site (the i18n lint rule and the string extractor both need that);
 * this constant exists for anything that has to name it.
 */
export const TEXT_DOMAIN = 'tangible-wp-appearance';

/** @return {Record<string, string>} ladder name => label */
export function ladderLabels() {
  return {
    primary: __('Primary', 'tangible-wp-appearance'),
    secondary: __('Secondary', 'tangible-wp-appearance'),
    info: __('Info', 'tangible-wp-appearance'),
    success: __('Success', 'tangible-wp-appearance'),
    warning: __('Warning', 'tangible-wp-appearance'),
    danger: __('Danger', 'tangible-wp-appearance'),
  };
}

/** @return {Record<string, string>} rung => label */
export function rungLabels() {
  return {
    strongest: _x('Strongest', 'colour ladder rung', 'tangible-wp-appearance'),
    stronger: _x('Stronger', 'colour ladder rung', 'tangible-wp-appearance'),
    strong: _x('Strong', 'colour ladder rung', 'tangible-wp-appearance'),
    base: _x('Base', 'colour ladder rung', 'tangible-wp-appearance'),
    soft: _x('Soft', 'colour ladder rung', 'tangible-wp-appearance'),
    subtle: _x('Subtle', 'colour ladder rung', 'tangible-wp-appearance'),
    subtlest: _x('Subtlest', 'colour ladder rung', 'tangible-wp-appearance'),
  };
}

/** @return {Record<string, string>} neutral role => label, matching TUI's role names */
export function neutralLabels() {
  return {
    bg: __('Background', 'tangible-wp-appearance'),
    bg_surface: __('Background surface', 'tangible-wp-appearance'),
    bg_muted: __('Background muted', 'tangible-wp-appearance'),
    bg_elevated: __('Background elevated', 'tangible-wp-appearance'),
    bg_inverted: __('Background inverted', 'tangible-wp-appearance'),
    bg_overlay: __('Background overlay', 'tangible-wp-appearance'),
    fg: __('Foreground', 'tangible-wp-appearance'),
    fg_secondary: __('Foreground secondary', 'tangible-wp-appearance'),
    fg_muted: __('Foreground muted', 'tangible-wp-appearance'),
    fg_on_accent: __('Foreground on accent', 'tangible-wp-appearance'),
    fg_inverted: __('Foreground inverted', 'tangible-wp-appearance'),
    border: __('Border', 'tangible-wp-appearance'),
    divider: __('Divider', 'tangible-wp-appearance'),
  };
}

export function focusRingLabel() {
  return __('Focus ring', 'tangible-wp-appearance');
}

/**
 * A human name for a token path in the effective colour map, for the
 * contrast warnings: `['ladders','primary','base']` → "Primary".
 *
 * @param {string[]} path
 * @return {string} the translated name
 */
export function describePath(path) {
  if (path[0] === 'ladders') {
    const ladder = ladderLabels()[path[1]] ?? path[1];
    return path[2] === 'base' ? ladder : `${ladder} ${rungLabels()[path[2]] ?? path[2]}`;
  }
  if (path[0] === 'neutral') {
    return neutralLabels()[path[1]] ?? path[1];
  }
  if (path[0] === 'focus_ring') {
    return focusRingLabel();
  }
  return path.join('.');
}
