import { createInterpolateElement, useId } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Switch } from '@tangible/ui';
import { prefersThemeColors, withThemeColorsPreferred } from '../theme-colors';
import { SettingsRow } from './settings-row';

/**
 * Whose colours win when the site's WordPress theme brings its own. Only
 * shown when it does.
 *
 * @param {Object}   props
 * @param {Object}   props.draft
 * @param {Object}   props.themeColors the boot object's `theme_colors`
 * @param {Function} props.onChange    (theme => theme) => void
 */
export function ThemeColorsRow({ draft, themeColors, onChange }) {
  const helpId = useId();
  const preferred = prefersThemeColors(draft);

  return (
    <SettingsRow
      title={__('Theme colors', 'tangible-wp-appearance')}
      description={sprintf(
        /* translators: %s: the active WordPress theme's name */
        __('Your site’s theme, %s, has its own colors.', 'tangible-wp-appearance'),
        themeColors.name
      )}
    >
      <div className="tangible-appearance-theme-colors">
        <Switch
          size="sm"
          checked={preferred}
          onCheckedChange={(on) => onChange((theme) => withThemeColorsPreferred(theme, on))}
          label={__(
            'Use the theme’s colors instead of the ones set here',
            'tangible-wp-appearance'
          )}
          aria-describedby={helpId}
        />
        <p id={helpId} className="tangible-appearance-row__description">
          {preferred
            ? __(
                'Only colors the theme doesn’t have are listed below. The others you set here are kept, and apply again when you turn this off.',
                'tangible-wp-appearance'
              )
            : __(
                'Colors you set here win. The theme’s fill in the rest.',
                'tangible-wp-appearance'
              )}
          {themeColors.edit_url && (
            <>
              {' '}
              {createInterpolateElement(
                __('<a>Edit the theme’s colors</a>', 'tangible-wp-appearance'),
                // eslint-disable-next-line jsx-a11y/anchor-has-content
                { a: <a href={themeColors.edit_url} /> }
              )}
            </>
          )}
        </p>
      </div>
    </SettingsRow>
  );
}
