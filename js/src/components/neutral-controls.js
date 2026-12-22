import { TUI_DEFAULTS } from '../defaults';
import { focusRingLabel, neutralLabels } from '../labels';
import { getAt, withFocusRing, withNeutral } from '../theme-draft';
import { ColorControl } from './color-control';

/**
 * The neutral roles, laid out as the design groups them: the surfaces on
 * one line, the text colours on the next, then border, divider and the
 * focus ring each on their own.
 */
const GROUPS = [
  ['bg', 'bg_surface', 'bg_muted', 'bg_elevated', 'bg_inverted', 'bg_overlay'],
  ['fg', 'fg_secondary', 'fg_muted', 'fg_on_accent', 'fg_inverted'],
  ['border'],
  ['divider'],
];

/**
 * @param {Object}   props
 * @param {Object}   props.draft
 * @param {Function} props.onChange (theme => theme) => void
 * @param {Object}   props.errors
 */
export function NeutralControls({ draft, onChange, errors }) {
  const labels = neutralLabels();
  const stored = getAt(draft, ['colors', 'neutral']) ?? {};
  const focusRing = getAt(draft, ['colors', 'focus_ring']);

  return (
    <div className="tangible-appearance-neutrals">
      {GROUPS.map((roles) => (
        <div key={roles[0]} className="tangible-appearance-neutrals__group">
          {roles.map((role) => (
            <ColorControl
              key={role}
              label={labels[role]}
              value={stored[role] ?? TUI_DEFAULTS.neutral[role]}
              overridden={role in stored}
              onChange={(hex) => onChange((theme) => withNeutral(theme, role, hex))}
              onReset={() => onChange((theme) => withNeutral(theme, role, null))}
              alpha={role === 'bg_overlay'}
              error={errors[`colors.neutral.${role}`]}
            />
          ))}
        </div>
      ))}
      <div className="tangible-appearance-neutrals__group">
        <ColorControl
          label={focusRingLabel()}
          value={focusRing ?? TUI_DEFAULTS.focus_ring}
          overridden={focusRing !== undefined}
          onChange={(hex) => onChange((theme) => withFocusRing(theme, hex))}
          onReset={() => onChange((theme) => withFocusRing(theme, null))}
          error={errors['colors.focus_ring']}
        />
      </div>
    </div>
  );
}
