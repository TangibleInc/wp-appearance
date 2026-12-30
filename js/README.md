# @tangible/wp-appearance

The Tangible Appearance settings panel: one site-wide TUI theme for every
Tangible plugin, edited as sparse token overrides and stored by the
`tangible/wp-appearance` PHP package (`tangible/v1/appearance`).

```sh
npm install @tangible/wp-appearance
```

This repository holds both halves: the PHP package at the root (Composer, `tangible/wp-appearance`)
and this JS package in `js/` (npm). They used to live in lms-monorepo.

Published with `src/` compiled to plain ES modules (Babel, same file layout). Each plugin bundles the panel into its own
`build/tangible-appearance.*` bundle and offers it to the PHP package, which
arbitrates between plugins' builds (newest package version wins) and enqueues
exactly one on the canonical page, `options-general.php?page=tangible_appearance`.

```js
// plugins/<plugin>/client/apps/appearance/index.js
import './appearance.scss';
import { mountAppearancePage } from '@tangible/wp-appearance';

document.addEventListener('DOMContentLoaded', () => mountAppearancePage());
```

```scss
// plugins/<plugin>/client/apps/appearance/appearance.scss
@use '@tangible/ui/styles/themes/wp-admin';
@use '@tangible/wp-appearance/styles/appearance';

@include wp-admin.wp-admin-theme;
@include appearance.appearance-page;
```

## What the panel knows that PHP does not

- **TUI's defaults.** Read from `@tangible/ui/figma-tokens.json` at build time,
  so the panel shows the installed TUI's values for anything not overridden.
  PHP prints deltas only.
- **Ladder derivation.** A base colour becomes seven rungs in OKLCH, shaped
  after TUI's own palettes. `mode: 'derived'` re-derives when the base changes;
  `mode: 'custom'` edits rungs individually. PHP emits the stored rungs verbatim.
- **Dark mode.** Saving fills in `colors_dark` from the light colors
  (`completeDark`): the brand color where it is legible on TUI's dark surfaces,
  otherwise the nearest lightness that is. Anything that saves a theme without
  the panel has to do the same, or dark mode shows TUI's own colors.
- **The WordPress theme's colors.** When the theme offers some (the PHP package's
  `tangible_appearance_theme_colors` filter), untouched controls show them, and a
  switch lets them win (`prefer_theme_colors`). `appliedTheme()` is the JS mirror
  of `ThemeColors::applyTo()`; the preview and the contrast checks read it.
- **Contrast.** Non-blocking WCAG warnings for the pairs that matter most:
  accent fills against the foreground on them, the focus ring against the
  surfaces it sits on, muted text against the page.

## Also exported

`AppearanceLinkThrough` — the short panel each plugin's own settings page
shows on its Appearance tab, pointing at the canonical page.

`SettingsRow`, `PxInput`, `ResetButton`, `ColorControl` — the panel's own
settings-row primitives, for a plugin settings page that should read as this
one (tangible-login-styles is the first). Include `appearance.appearance-page`
in that page's stylesheet for their geometry.

## Releasing

Bump `version` in `js/package.json`, merge, then tag and push: `git tag @tangible/wp-appearance@0.2.1 && git push origin @tangible/wp-appearance@0.2.1`.
`.github/workflows/publish.yml` publishes `js/` to npm through npm trusted publishing (OIDC): no
token; npmjs.com names this repository and that workflow as the package's trusted publisher.

Tags that start with the package name are npm's; the PHP package's versions are the bare `x.y.z`
tags. Never tag `v0.2.1`: Packagist reads it as version 0.2.1 of the PHP package.
