import { useEffect, useId, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { TextInput } from '@tangible/ui';

/**
 * A pixel value: a small numeric field with a "px" suffix, the design's
 * "Composed Field". Typing is buffered locally so a half-typed "1." does
 * not round-trip through the draft as NaN; a number commits as you type,
 * and blur snaps the text back to the committed value.
 *
 * @param {Object}   props
 * @param {string}   props.label
 * @param {number}   props.value       the effective value
 * @param {Function} props.onChange    (number) => void
 * @param {number}   [props.min]
 * @param {number}   [props.max]
 * @param {number}   [props.step]
 * @param {string}   [props.error]
 * @param {boolean}  [props.hideLabel] keep the label for AT only (grouped fields)
 */
export function PxInput({ label, value, onChange, min = 0, max = 9999, step = 1, error, hideLabel }) {
  const id = useId();
  const errorId = useId();
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  // Follow the value from outside (a reset, a preset) — but never while
  // the field is being typed in. Backspacing "1.5" to "1." commits 1, and
  // snapping the text to "1" at that moment turns the next keystroke into
  // "12" where "1.2" was meant.
  useEffect(() => {
    if (!focused) setText(String(value));
  }, [value, focused]);

  const handleChange = (event) => {
    const next = event.target.value;
    setText(next);
    const number = Number(next);
    if (next.trim() !== '' && Number.isFinite(number) && number >= min && number <= max) {
      onChange(number);
    }
  };

  return (
    <div className="tangible-appearance-px">
      <label
        htmlFor={id}
        className={
          hideLabel ? 'screen-reader-text' : 'tangible-appearance-control__label'
        }
      >
        {label}
      </label>
      <TextInput
        id={id}
        type="number"
        inputMode="decimal"
        size="md"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setText(String(value));
        }}
        suffix="px"
        /* translators: %s: the field's label, e.g. "Base font size" */
        aria-label={sprintf(__('%s in pixels', 'tangible-wp-appearance'), label)}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        className="tangible-appearance-px__field"
      />
      {error && (
        <p id={errorId} className="tangible-appearance-control__error">
          {error}
        </p>
      )}
    </div>
  );
}
