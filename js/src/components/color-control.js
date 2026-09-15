import { useId } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { ColorField, IconButton } from '@tangible/ui';

/**
 * One colour token: its label with the reset control beside it, and the
 * swatch-plus-hex field below. The reset is "delete the override", which
 * is why it is a plain icon with no confirmation — there is nothing to
 * lose but a delta, and the default comes straight back.
 *
 * @param {Object}   props
 * @param {string}   props.label
 * @param {string}   props.value      the effective colour (override or default)
 * @param {boolean}  props.overridden whether a stored override exists
 * @param {Function} props.onChange   (hex) => void
 * @param {Function} props.onReset    () => void
 * @param {boolean}  [props.alpha]    offer an alpha channel (the overlay)
 * @param {string}   [props.error]    a validation message from the server
 */
export function ColorControl({ label, value, overridden, onChange, onReset, alpha = false, error }) {
  const fieldId = useId();
  const errorId = useId();

  return (
    <div className="tangible-appearance-control">
      <div className="tangible-appearance-control__head">
        <label htmlFor={fieldId} className="tangible-appearance-control__label">
          {label}
        </label>
        <IconButton
          icon="system/arrow-counterclockwise"
          /* translators: %s: a colour token's name, e.g. "Primary" */
          label={sprintf(__('Reset %s to default', 'tangible-wp-appearance'), label)}
          showTooltip
          size="sm"
          variant="ghost"
          disabled={!overridden}
          onClick={onReset}
          className="tangible-appearance-control__reset"
        />
      </div>
      <ColorField
        id={fieldId}
        value={value}
        onValueChange={onChange}
        formats={['hex']}
        alpha={alpha}
        size="md"
        labels={{ trigger: label }}
        className="tangible-appearance-control__field"
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
      />
      {/* Plain text, associated to the field via aria-describedby — the
          page's failure banner is the one live region, so a save that
          fails on many fields announces once rather than once per field. */}
      {error && (
        <p id={errorId} className="tangible-appearance-control__error">
          {error}
        </p>
      )}
    </div>
  );
}
