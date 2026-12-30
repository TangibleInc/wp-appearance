import { useMemo } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { NEUTRAL_ROLES } from '../defaults';
import { ladderLabels } from '../labels';
import { defaultsWith, prefersThemeColors } from '../theme-colors';
import { getAt } from '../theme-draft';
import { ContrastNotices } from './contrast-notices';
import { LadderRow } from './ladder-row';
import { NeutralControls } from './neutral-controls';
import { SettingsRow } from './settings-row';
import { ThemeColorsRow } from './theme-colors-row';

/**
 * Colors: brand, semantic and neutral, in TUI's own vocabulary. The
 * mockup's labels are literally TUI's role names, so no invented scale.
 *
 * While the WordPress theme's colours are preferred, the ones it has are left
 * out: setting them here would do nothing.
 *
 * @param {Object}      props
 * @param {Object}      props.draft
 * @param {Object}      props.applied     the draft with the theme's colours applied
 * @param {Object|null} props.themeColors the WordPress theme's colours, if it has any
 * @param {Function}    props.onChange    (theme => theme) => void
 * @param {Object}      props.errors      path => message
 */
export function ColorsSection({ draft, applied, themeColors, onChange, errors }) {
  const labels = ladderLabels();
  const defaults = useMemo(() => defaultsWith(themeColors), [themeColors]);
  const hidden = (path) =>
    prefersThemeColors(draft) && getAt(themeColors, ['colors', ...path]) !== undefined;
  const shown = (names) => names.filter((name) => !hidden([name]));
  const brand = shown(['primary', 'secondary']);
  const semantic = shown(['info', 'success', 'warning', 'danger']);
  const hasNeutrals =
    NEUTRAL_ROLES.some((role) => !hidden(['neutral', role])) || !hidden(['focus_ring']);

  return (
    <div className="tangible-appearance-section">
      {themeColors && (
        <ThemeColorsRow draft={draft} themeColors={themeColors} onChange={onChange} />
      )}

      {brand.length > 0 && (
        <SettingsRow
          title={__('Brand colors', 'tangible-wp-appearance')}
          description={
            brand.includes('primary')
              ? __(
                  'Primary is your main accent. Secondary drives neutral interactive chrome: secondary buttons, chips, switches and hover states. It ships neutral grey, so give it a hue only if you want that chrome tinted.',
                  'tangible-wp-appearance'
                )
              : __(
                  'Secondary drives neutral interactive chrome: secondary buttons, chips, switches and hover states. It ships neutral grey, so give it a hue only if you want that chrome tinted.',
                  'tangible-wp-appearance'
                )
          }
        >
          {brand.map((name) => (
            <LadderRow
              key={name}
              name={name}
              label={labels[name]}
              draft={draft}
              onChange={onChange}
              errors={errors}
              defaults={defaults}
            />
          ))}
        </SettingsRow>
      )}

      {semantic.length > 0 && (
        <SettingsRow
          title={__('Semantic colors', 'tangible-wp-appearance')}
          description={__(
            'Reserved meanings: correct and incorrect answers, hints, time warnings. Most sites should leave these alone.',
            'tangible-wp-appearance'
          )}
        >
          {semantic.map((name) => (
            <LadderRow
              key={name}
              name={name}
              label={labels[name]}
              draft={draft}
              onChange={onChange}
              errors={errors}
              defaults={defaults}
            />
          ))}
        </SettingsRow>
      )}

      {hasNeutrals && (
        <SettingsRow
          title={__('Neutral colors', 'tangible-wp-appearance')}
          description={__(
            'Surfaces, text, borders and the focus ring. These carry everything the accents do not.',
            'tangible-wp-appearance'
          )}
        >
          <NeutralControls
            draft={draft}
            onChange={onChange}
            errors={errors}
            defaults={defaults}
            hidden={hidden}
          />
        </SettingsRow>
      )}

      <ContrastNotices theme={applied} />
    </div>
  );
}
