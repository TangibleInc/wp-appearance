# wp-appearance

`tangible/wp-appearance` is how Tangible looks on a WordPress site. It does two jobs for every Tangible plugin on the site:

- **One Tangible UI stylesheet.** Each plugin compiles its own copy of [Tangible UI](https://github.com/TangibleInc/design) (TUI). The page loads one of them, under the shared `tangible-ui` handle, chosen by the rules below.
- **One site-wide front-end theme.** A site owner sets colors and layout once, at Settings → Tangible Appearance, and every plugin's front end follows.

This repository holds both halves: the PHP package at the root (Composer, `tangible/wp-appearance`) and the settings panel in [`js/`](js/README.md) (npm, `@tangible/wp-appearance`).

```sh
composer require tangible/wp-appearance
npm install @tangible/wp-appearance
```

## Use in a plugin

At plugin boot (`plugins_loaded`), offer the plugin's builds and register:

```php
use Tangible\WP\Appearance\Bootstrap;
use Tangible\WP\Appearance\PanelBundle;
use Tangible\WP\Appearance\TuiProfile;
use Tangible\WP\Appearance\TuiStylesheet;

$path = plugin_dir_path( __FILE__ );
$url  = plugins_url( '/', __FILE__ );

TuiStylesheet::offerFromBuild( $path, $url, TuiProfile::Full ); // build/tangible-ui.*
PanelBundle::offerFromBuild( $path, $url );                     // build/tangible-appearance.*
Bootstrap::register();
```

Then, wherever the plugin enqueues a stylesheet that sits on TUI, ask for the shared handle as a dependency:

```php
wp_enqueue_style( 'my-plugin', $url . 'build/my-plugin.css', TuiStylesheet::dependencies() );
```

`dependencies()` returns `[ 'tangible-ui' ]`, plus any handles passed to it. It returns only those extra handles when no plugin offered a TUI build, for example in a fresh checkout before a build, so nothing points at a 404.

Several plugins can bundle this package. Load it through an autoloader that picks the newest copy (`automattic/jetpack-autoloader`), so the site has one set of classes. `Bootstrap::register()` runs once however many plugins call it.

## The shared TUI stylesheet

Every plugin offers its build. The first time anything asks for the handle, the package registers one of them:

1. A **full** build beats a **subset** (`TuiProfile::Subset`, a build that compiles only some components), whatever the versions. A subset serving the page would leave other plugins' components unstyled.
2. Between builds of the same profile, the **newest TUI** wins. A plugin's markup only assumes its own TUI version or an older one.
3. On a tie, the **first offer** wins.

Offer at `plugins_loaded`. Ask from an enqueue hook or `init`, never during `plugins_loaded`: asking there decides before every plugin has offered, and triggers `_doing_it_wrong()`. Offers made after the first ask are ignored.

`offerFromBuild()` reads `build/tangible-ui.css`, its `.asset.php` (the build hash) and its `.meta.php` (`[ 'package' => '@tangible/ui', 'version' => '0.3.8' ]`). A build without the `.meta.php` still competes, as the oldest possible TUI. `TuiStylesheet::offer()` takes the same facts directly, for a build in another shape. `TuiStylesheet::serving()` returns the winning offer.

## The site theme

The theme lives in the `tangible_appearance` option and is stored **sparse**: only the values a site owner changed. PHP never knows TUI's defaults. It prints the changes as CSS custom properties, and TUI's own stylesheet supplies everything else, so a TUI upgrade that improves a default reaches every site.

```
version        1
color_scheme   light | auto | dark (reserved: nothing reads it yet)
prefer_theme_colors   true, or absent: the WordPress theme's colors win
colors         primary|secondary|info|success|warning|danger:
                 { mode: derived|custom, base?: color,
                   ladder: { strongest, stronger, strong, base, soft, subtle, subtlest } }
               neutral: { bg, bg_surface, …, border, divider }
               focus_ring: color
colors_dark    the same shape, for TUI's dark palette (the panel derives it from `colors`)
layout         spacing_base, base_font_size, border_width, border_width_bold: px
               radius_preset: squared|rounded|pill|custom
               radius: { xs, sm, md, lg, xl }: px
```

The panel derives color ladders and radius steps. PHP stores and prints the results and does no color math.

On save the panel also derives `colors_dark` from the color ladders, the text on accents and the focus ring, so a site's brand shows in dark mode too. It keeps the chosen color where that is legible on TUI's dark surfaces and otherwise moves it to the nearest lightness that is. Other neutrals stay on TUI's dark values. A dark ladder stored with `mode: custom` is never changed. A theme saved before the panel did this has no dark colors until it's saved again; the page says so where dark mode settings are shown.

### Colors from the WordPress theme

A theme with colors of its own can offer them, so Tangible plugins match it:

```php
add_filter( 'tangible_appearance_theme_colors', fn (): array => [
	'colors'      => [
		'primary'    => [ 'mode' => 'custom', 'ladder' => [ 'strongest' => '#0b1352', /* … all seven shades … */ ] ],
		'neutral'    => [ 'bg' => '#ffffff', 'fg' => '#111928' ],
		'focus_ring' => '#2563eb',
	],
	'colors_dark' => [ /* the same, for dark */ ],
] );
```

The shape is the stored one, and every value must be a literal color, not `var()`. Anything invalid is dropped on its own, and so is a ladder without all seven shades. Offer both halves: a ladder without a dark one gets TUI's in dark mode.

Colors set in Tangible Appearance win, and the theme's fill in the rest. When a theme offers colors, the settings page shows a switch that turns that round (`prefer_theme_colors`). Nothing is lost: the settings stay stored, and layout and any color the theme doesn't have still come from them. The theme's colors are never stored, so a change to them shows at once.

### Printing

On the **front end only**, the package attaches the theme to the `tangible-ui` handle as inline CSS (`wp_enqueue_scripts`, priority 100). A page that loads no Tangible stylesheet prints nothing. wp-admin keeps the plugins' WordPress-admin look on purpose: a site's brand doesn't belong there.

The overrides are printed at `:where(.tui-interface)`, zero specificity, after TUI's own tokens, so they win on source order and TUI's dark mode still applies. The dark overrides are printed at TUI's own dark selectors: `data-theme="dark"` on the interface or on an ancestor, and `data-theme="auto"` when the visitor's system is dark. **A plugin stylesheet must never set TUI variables at a higher specificity:** it prints after `tangible-ui` and would beat both the site's theme and dark mode.

| API | Does |
|---|---|
| `Appearance::load()` | The stored theme. |
| `ThemeColors::applyTo( array $theme )` | The stored theme with the WordPress theme's colors applied: what the front end prints. Use it wherever you print a theme yourself. |
| `Appearance::save( array $theme )` | Validates and replaces the whole theme. Throws `InvalidAppearance`, whose `errors` are keyed by dotted path. |
| `Appearance::normalize( array $theme )` | Validates without saving. |
| `CssEmitter::css( array $theme, ?string $scope = null )` | The theme as CSS. A `$scope` writes it for `[data-tangible-theme="<scope>"]` instead of the whole site. |
| `CssEmitter::frontEndBase()` | What every Tangible front end shares before the theme: the site theme's font family and size, so plugin output reads as part of the site. |

## Settings page and REST

- **The page:** `options-general.php?page=tangible_appearance` (`AppearancePage::url()`), for `manage_options`. It's a mount point: the panel owns the form and saves over REST. The page loads the newest panel build that any plugin offered (`PanelBundle`). If none did, it says the panel hasn't been built. Each plugin's own settings page links here rather than repeating the settings; the JS package's `AppearanceLinkThrough` draws that link.
- **REST:** `tangible/v1/appearance`, for `manage_options`. `GET` returns the stored theme. `PUT` takes the complete theme as a JSON object and replaces it, so a key left out is reset. A theme that fails validation answers 400 `tangible_appearance_invalid`, with every problem in `errors`.

## Hooks

- **`tangible_appearance_previews`** (filter): content for the panel's live preview, one entry per plugin. Each entry is `[ 'id' => 'quiz', 'label' => __( 'Quiz', 'my-plugin' ), 'render' => fn (): string => '…', 'enqueue' => fn () => … ]`. `id` is `[a-z0-9_-]`, `enqueue` is optional, and an invalid or failing entry is dropped with `_doing_it_wrong()`. The HTML is placed in a `.tui-interface` frame on the settings page, not an iframe, so the plugin's own front-end styles apply. Scripts that enhance that markup should start on the `tangible-appearance:preview-mounted` document event (the frame is in `detail.root`), not on `DOMContentLoaded`.
- **`tangible_appearance_dark_mode`** (filter): whether the settings page shows its dark mode settings. Default `false`. Return `true` from a plugin that puts dark mode on the site, or from a snippet: `add_filter( 'tangible_appearance_dark_mode', '__return_true' );`. It only affects what the page shows: dark colors are always derived on save and printed, so any interface with `data-theme="dark"` gets the site's brand.
- **`tangible_appearance_theme_colors`** (filter): the active WordPress theme's colors; see [Colors from the WordPress theme](#colors-from-the-wordpress-theme). Default none.
- **`tangible_appearance_docs_url`** (filter): where the panel's help link points. Default `https://docs.tangiblelms.com/`.

## Translations

Strings use the package's own text domain, `tangible-wp-appearance`. A plugin bundling the package translates them from its own language pack with [`tangible/wp-package-translations`](https://github.com/TangibleInc/wp-package-translations). Plugin Check reports the domain as `TextDomainMismatch`, which is expected with that pattern.

## Develop

Needs PHP 8.2+. The PHP tests need no WordPress: the bootstrap stubs the few functions the package calls.

```sh
composer install
composer test
```

CI runs them on PHP 8.2 and 8.4. The JavaScript half has its own tests and CI; see [`js/README.md`](js/README.md).

## Releasing

The PHP package's versions are the bare `x.y.z` tags Packagist reads. The npm package's are the `@tangible/wp-appearance@x.y.z` tags; see [`js/README.md`](js/README.md#releasing).

## License

GPL-2.0-only.
