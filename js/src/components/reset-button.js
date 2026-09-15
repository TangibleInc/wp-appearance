import { __, sprintf } from '@wordpress/i18n';
import { IconButton } from '@tangible/ui';

/**
 * The per-row reset. "Delete the override" rather than "restore a
 * remembered value", which is why it is a plain icon with no confirmation:
 * there is nothing to lose but a delta, and the default comes straight
 * back. Disabled when there is no override to delete.
 *
 * @param {Object}   props
 * @param {string}   props.label      what is being reset, e.g. "Primary"
 * @param {boolean}  props.overridden
 * @param {Function} props.onReset
 */
export function ResetButton({ label, overridden, onReset }) {
  return (
    <IconButton
      icon="system/arrow-counterclockwise"
      /* translators: %s: a setting's name, e.g. "Primary" */
      label={sprintf(__('Reset %s to default', 'tangible-wp-appearance'), label)}
      showTooltip
      size="sm"
      variant="ghost"
      disabled={!overridden}
      onClick={onReset}
      className="tangible-appearance-control__reset"
    />
  );
}
