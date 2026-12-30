// @tangible/wp-appearance — the Tangible Appearance settings panel.
//
// Consumed as source and bundled by each plugin's webpack into its own
// `build/tangible-appearance.*`, which the plugin offers to the PHP package
// (Tangible\WP\Appearance\PanelBundle) at boot.

export { mountAppearancePage } from './mount';
export { AppearancePage } from './components/appearance-page';
export { AppearanceLinkThrough } from './components/link-through';
// The settings-row primitives, for a plugin's own settings page that wants
// to read as this one: the label-column row, the pixel field, the per-row
// reset and the colour control. Include styles/appearance's mixin for
// their geometry.
export { SettingsRow } from './components/settings-row';
export { PxInput } from './components/px-input';
export { ResetButton } from './components/reset-button';
export { ColorControl } from './components/color-control';

// The pure parts, for anything else that wants to reason about a theme.
export { deriveLadder, RUNGS } from './ladder';
export { contrastRatio, contrastFailures, CONTRAST_PAIRS } from './contrast';
export {
  TUI_DEFAULTS,
  TUI_DARK_DEFAULTS,
  TUI_LAYOUT_DEFAULTS,
  TUI_VERSION,
  LADDERS,
  NEUTRAL_ROLES,
  RADIUS_STEPS,
} from './defaults';
export {
  effectiveColors,
  effectiveLadder,
  effectiveLayout,
  LAYOUT_NUMBERS,
  PILL_STEPS,
  RADIUS_PRESETS,
  radiusForPreset,
  withLayoutNumber,
  withoutRadius,
  withRadiusPreset,
  withRadiusStep,
  withFocusRing,
  withLadderBase,
  withLadderMode,
  withLadderRung,
  withNeutral,
  withoutLadder,
} from './theme-draft';
export {
  appliedTheme,
  defaultsWith,
  prefersThemeColors,
  withThemeColorsPreferred,
} from './theme-colors';
export { completeDark, deriveDarkLadder, effectiveDarkColors } from './dark-theme';
export { APPEARANCE_PATH, fetchTheme, saveTheme } from './api';
export { previewStyle, previewCss } from './preview-style';
// Plugins whose preview content mounts JavaScript import these BY PATH
// ('@tangible/wp-appearance/src/preview-event') so a front-end bundle
// does not pull the panel in; re-exported here for completeness.
export { PREVIEW_MOUNTED_EVENT, dispatchPreviewMounted, onPreviewMounted } from './preview-event';
