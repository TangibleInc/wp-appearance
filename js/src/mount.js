import { createRoot } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
// By path, not from the kit's index: the index re-exports the block-editor
// island utilities too, and their @wordpress/* imports would land on this
// bundle's dependency list — the whole block editor, for a settings page.
import { LxpToastProvider } from '@tangible/wp-editor-kit/src/components/lxp-toast-provider';
import { AppearancePage } from './components/appearance-page';

/**
 * Mount the panel on the canonical page. PHP prints the mount point and a
 * `window.tangibleAppearance` boot object carrying the stored theme (so the
 * first paint needs no GET), the mount id and the docs URL.
 *
 * @param {Object} [options]
 * @param {string} [options.rootId] overrides the boot object's mount id
 * @return {import('react-dom/client').Root|null} the React root, or null when the mount point is absent
 */
export function mountAppearancePage(options = {}) {
  const boot = window.tangibleAppearance ?? {};
  const root = document.getElementById(
    options.rootId ?? boot.root_id ?? 'tangible-appearance-root'
  );
  if (!root) {
    return null;
  }

  const reactRoot = createRoot(root);
  reactRoot.render(
    <LxpToastProvider regionLabel={__('Appearance notifications', 'tangible-wp-appearance')}>
      <AppearancePage
        initialTheme={boot.theme}
        docsUrl={boot.docs_url}
        previews={Array.isArray(boot.previews) ? boot.previews : []}
      />
    </LxpToastProvider>
  );
  return reactRoot;
}
