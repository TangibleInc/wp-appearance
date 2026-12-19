import { useId } from '@wordpress/element';

/**
 * The design's settings row: a 200px label-and-helper column, then the
 * controls. Every section is a stack of these.
 *
 * @param {Object}                    props
 * @param {string}                    props.title
 * @param {import('react').ReactNode} [props.description]
 * @param {import('react').ReactNode} props.children
 */
export function SettingsRow({ title, description, children }) {
  const headingId = useId();

  return (
    <div className="tangible-appearance-row" role="group" aria-labelledby={headingId}>
      <div className="tangible-appearance-row__label">
        <h3 id={headingId} className="tangible-appearance-row__title">
          {title}
        </h3>
        {description && <p className="tangible-appearance-row__description">{description}</p>}
      </div>
      <div className="tangible-appearance-row__content">{children}</div>
    </div>
  );
}
