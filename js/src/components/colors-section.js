import { __ } from '@wordpress/i18n';
import { ladderLabels } from '../labels';
import { ContrastNotices } from './contrast-notices';
import { LadderRow } from './ladder-row';
import { NeutralControls } from './neutral-controls';
import { SettingsRow } from './settings-row';

/**
 * Colors: brand, semantic and neutral, in TUI's own vocabulary. The
 * mockup's labels are literally TUI's role names, so no invented scale.
 *
 * @param {Object}   props
 * @param {Object}   props.draft
 * @param {Function} props.onChange (theme => theme) => void
 * @param {Object}   props.errors   path => message
 */
export function ColorsSection({ draft, onChange, errors }) {
  const labels = ladderLabels();

  return (
    <div className="tangible-appearance-section">
      <SettingsRow
        title={__('Brand colors', 'tangible-wp-appearance')}
        description={__(
          'Primary is your main accent. Secondary drives neutral interactive chrome: secondary buttons, chips, switches and hover states. It ships neutral grey, so give it a hue only if you want that chrome tinted.',
          'tangible-wp-appearance'
        )}
      >
        {['primary', 'secondary'].map((name) => (
          <LadderRow
            key={name}
            name={name}
            label={labels[name]}
            draft={draft}
            onChange={onChange}
            errors={errors}
          />
        ))}
      </SettingsRow>

      <SettingsRow
        title={__('Semantic colors', 'tangible-wp-appearance')}
        description={__(
          'Reserved meanings: correct and incorrect answers, hints, time warnings. Most sites should leave these alone.',
          'tangible-wp-appearance'
        )}
      >
        {['info', 'success', 'warning', 'danger'].map((name) => (
          <LadderRow
            key={name}
            name={name}
            label={labels[name]}
            draft={draft}
            onChange={onChange}
            errors={errors}
          />
        ))}
      </SettingsRow>

      <SettingsRow
        title={__('Neutral colors', 'tangible-wp-appearance')}
        description={__(
          'Surfaces, text, borders and the focus ring. These carry everything the accents do not.',
          'tangible-wp-appearance'
        )}
      >
        <NeutralControls draft={draft} onChange={onChange} errors={errors} />
      </SettingsRow>

      <ContrastNotices draft={draft} />
    </div>
  );
}
