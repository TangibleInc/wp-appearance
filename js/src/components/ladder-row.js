import { useId } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { ColorField, Icon, Switch } from '@tangible/ui';
import { RUNGS } from '../ladder';
import { rungLabels } from '../labels';
import {
  effectiveLadder,
  withLadderBase,
  withLadderMode,
  withLadderRung,
  withoutLadder,
} from '../theme-draft';
import { ColorControl } from './color-control';

/**
 * One theme ladder: the base colour on the left, the seven shades on the
 * right, and the Custom switch that decides whether the shades follow the
 * base (derived) or are authored one by one.
 *
 * @param {Object}   props
 * @param {string}   props.name     primary | secondary | info | success | warning | danger
 * @param {string}   props.label
 * @param {Object}   props.draft    the draft theme
 * @param {Function} props.onChange (theme => theme) => void
 * @param {Object}   props.errors   path => message, from the server
 * @param {Object}   props.defaults what an untouched ladder shows
 */
export function LadderRow({ name, label, draft, onChange, errors, defaults }) {
  const ladder = effectiveLadder(draft, name, defaults);
  const shadesId = useId();
  const rungs = rungLabels();
  const custom = ladder.mode === 'custom';

  return (
    <div className="tangible-appearance-ladder">
      <ColorControl
        label={label}
        value={ladder.base}
        overridden={ladder.overridden}
        onChange={(hex) => onChange((theme) => withLadderBase(theme, name, hex, defaults))}
        onReset={() => onChange((theme) => withoutLadder(theme, name))}
        error={errors[`colors.${name}.base`] ?? errors[`colors.${name}`]}
      />

      <div className="tangible-appearance-ladder__shades">
        <div className="tangible-appearance-ladder__head">
          <span id={shadesId} className="tangible-appearance-control__label">
            {__('Color shades', 'tangible-wp-appearance')}
          </span>
          <Switch
            size="sm"
            checked={custom}
            onCheckedChange={(on) =>
              onChange((theme) => withLadderMode(theme, name, on ? 'custom' : 'derived', defaults))
            }
            label={__('Custom', 'tangible-wp-appearance')}
            /* translators: %s: a ladder's name, e.g. "Primary" */
            aria-label={sprintf(__('Custom shades for %s', 'tangible-wp-appearance'), label)}
          />
        </div>

        <ul className="tangible-appearance-shades" aria-labelledby={shadesId}>
          {RUNGS.map((rung) => {
            const hex = ladder.rungs[rung];
            const rungName = `${label} ${rungs[rung]}`;
            const error = errors[`colors.${name}.ladder.${rung}`];
            const errorId = `${shadesId}-${rung}-error`;
            return (
              <li
                key={rung}
                className={`tangible-appearance-shade is-rung-${rung}`}
                style={{ '--tangible-appearance-shade': hex }}
              >
                {custom ? (
                  <ColorField
                    value={hex}
                    onValueChange={(next) =>
                      onChange((theme) => withLadderRung(theme, name, rung, next, defaults))
                    }
                    formats={['hex']}
                    alpha={false}
                    showLabel={false}
                    variant="bare"
                    size="sm"
                    labels={{ trigger: rungName }}
                    className="tangible-appearance-shade__field"
                    aria-describedby={error ? errorId : undefined}
                    aria-invalid={error ? true : undefined}
                  />
                ) : (
                  <>
                    {/* The mark is decorative: the sr-only text beside it
                        already says which rung is the base. */}
                    {rung === 'base' && (
                      <Icon name="check" className="tangible-appearance-shade__mark" />
                    )}
                    <span className="screen-reader-text">
                      {rung === 'base'
                        ? sprintf(
                            /* translators: 1: ladder and rung name, 2: hex colour */
                            __('%1$s (base colour) %2$s', 'tangible-wp-appearance'),
                            rungName,
                            hex
                          )
                        : `${rungName} ${hex}`}
                    </span>
                  </>
                )}
                {error && (
                  <p id={errorId} className="tangible-appearance-control__error">
                    {error}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
