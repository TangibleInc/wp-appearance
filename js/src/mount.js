import { createRoot } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ToastProvider } from '@tangible/ui';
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
  // TUI's toasts, which its WordPress admin theme draws as admin snackbars: at
  // the bottom, as WordPress puts its own, staying 8s so a "saved" survives a
  // glance away.
  reactRoot.render(
    <ToastProvider placement="bottom" duration={8000} regionLabel={__('Appearance notifications', 'tangible-wp-appearance')}>
      <AppearancePage
        initialTheme={boot.theme}
        docsUrl={boot.docs_url}
        previews={Array.isArray(boot.previews) ? boot.previews : []}
        darkMode={boot.dark_mode === true}
        themeColors={boot.theme_colors ?? null}
      />
    </ToastProvider>
  );
  return reactRoot;
}
