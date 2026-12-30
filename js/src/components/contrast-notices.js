import { useMemo } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Icon, Notice } from '@tangible/ui';
import { contrastFailures } from '../contrast';
import { describePath } from '../labels';
import { effectiveColors } from '../theme-draft';

/**
 * Non-blocking WCAG warnings for the draft. The panel is handing a site
 * owner a colour picker pointed at every surface token, and the output
 * reaches every Tangible front end at once — this is the difference
 * between a theming feature and one that lets people ship an
 * inaccessible site. Advisory: nothing here stops a save.
 *
 * @param {Object} props
 * @param {Object} props.theme the draft with the WordPress theme's colours applied
 */
export function ContrastNotices({ theme }) {
  const failures = useMemo(() => contrastFailures(effectiveColors(theme)), [theme]);

  if (failures.length === 0) {
    return null;
  }

  return (
    <Notice theme="warning" size="sm" announce="off" className="tangible-appearance-contrast">
      <Notice.Head
        icon={<Icon name="alert-circle" size="md" />}
        title={__('Some colour pairs fall below WCAG AA contrast', 'tangible-wp-appearance')}
      />
      <Notice.Body>
        <ul className="tangible-appearance-contrast__list">
          {failures.map((failure) => (
            <li key={failure.id}>
              {sprintf(
                /* translators: 1: first colour name, 2: second colour name, 3: measured ratio, 4: required ratio */
                __('%1$s against %2$s is %3$s:1; %4$s:1 is the minimum.', 'tangible-wp-appearance'),
                describePath(failure.a),
                describePath(failure.b),
                failure.ratio.toFixed(1),
                failure.minimum
              )}
            </li>
          ))}
        </ul>
      </Notice.Body>
    </Notice>
  );
}
