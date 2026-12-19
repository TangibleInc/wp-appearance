/**
 * The contract between the settings page's live preview and the plugin
 * content inside it. The panel injects each plugin's server-rendered
 * preview after page load — long after any DOMContentLoaded mount ran —
 * and then dispatches this event on the document with the frame element
 * in `detail.root`. Content that mounts JavaScript (the quiz player, say)
 * listens and mounts into that root.
 *
 * Mirrors PreviewRegistry::MOUNTED_EVENT on the PHP side.
 */
export const PREVIEW_MOUNTED_EVENT = 'tangible-appearance:preview-mounted';

/**
 * @param {HTMLElement} root the preview frame that just received content
 */
export function dispatchPreviewMounted(root) {
  document.dispatchEvent(new CustomEvent(PREVIEW_MOUNTED_EVENT, { detail: { root } }));
}

/**
 * @param {(root: HTMLElement) => void} handler
 * @return {() => void} unsubscribe
 */
export function onPreviewMounted(handler) {
  const listener = (event) => {
    const root = event.detail?.root;
    if (root && typeof root.querySelectorAll === 'function') handler(root);
  };
  document.addEventListener(PREVIEW_MOUNTED_EVENT, listener);
  return () => document.removeEventListener(PREVIEW_MOUNTED_EVENT, listener);
}
