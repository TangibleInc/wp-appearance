import { __, sprintf } from '@wordpress/i18n';
import { Button } from '@tangible/ui';

/**
 * The short panel each plugin's own settings page shows on its Appearance
 * tab. Not a second editor: there is one canonical page, and this is the
 * door to it. Rendered inside the host page's own panel chrome.
 *
 * @param {Object} props
 * @param {string} props.href       the canonical page URL
 * @param {string} props.pluginName the host plugin, e.g. "Tangible Quiz"
 */
export function AppearanceLinkThrough({ href, pluginName }) {
  return (
    <div className="tangible-appearance-link-through">
      <h2 className="tangible-appearance-link-through__title">
        {__('Appearance', 'tangible-wp-appearance')}
      </h2>
      <p className="tangible-appearance-link-through__text">
        {sprintf(
          /* translators: %s: the host plugin's name */
          __(
            '%s shares one appearance with every Tangible plugin on this site: brand and semantic colours, neutrals and the focus ring, set once and applied everywhere on the front end.',
            'tangible-wp-appearance'
          ),
          pluginName
        )}
      </p>
      <div>
        <Button href={href} theme="primary">
          {__('Open Appearance settings', 'tangible-wp-appearance')}
        </Button>
      </div>
    </div>
  );
}
