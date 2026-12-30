import { useEffect, useId, useMemo, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { SegmentedControl } from '@tangible/ui';
import { dispatchPreviewMounted } from '../preview-event';
import { previewCss } from '../preview-style';
import { SettingsRow } from './settings-row';

/**
 * The live preview: each plugin's server-rendered content inside one
 * frame, with the DRAFT tokens applied by a stylesheet scoped to it. No
 * save, no round-trip, no iframe — the plugins' own front-end stylesheets
 * apply, which is the point.
 *
 * A stylesheet rather than an inline style because the content nests its
 * own `.tui-interface` roots, on which TUI re-declares every role; only a
 * rule that matches those too reaches them (see previewCss).
 *
 * Content is injected as HTML the plugins rendered on the server, so it
 * is trusted the way the page is. Each injection announces itself
 * (dispatchPreviewMounted) so content that mounts JavaScript — the quiz
 * player — can mount into the frame; the frame is keyed by preview id so
 * switching replaces the element rather than re-using one that another
 * script has claimed.
 *
 * @param {Object}                                      props
 * @param {Array<{id:string,label:string,html:string}>} props.previews from the boot object
 * @param {Object}                                      props.theme    the draft, completed, with the WordPress theme's colours applied
 * @param {boolean}                                     props.darkMode offer a dark preview
 */
export function PreviewSection({ previews, theme, darkMode }) {
  const [activeId, setActiveId] = useState(() => previews[0]?.id);
  const active = previews.find((preview) => preview.id === activeId) ?? previews[0];
  const frameRef = useRef(null);
  // useId yields ":r1:"-style ids; a leading letter makes it a selector.
  const frameId = `tangible-appearance-preview-${useId().replace(/:/g, '')}`;
  const [scheme, setScheme] = useState('light');
  const css = useMemo(() => previewCss(theme, frameId, scheme), [theme, frameId, scheme]);

  useEffect(() => {
    if (frameRef.current) {
      dispatchPreviewMounted(frameRef.current);
    }
  }, [active?.id]);

  if (!active) {
    return null;
  }

  return (
    <SettingsRow
      title={__('Live preview', 'tangible-wp-appearance')}
      description={__(
        'How your settings will look, before you save them. Each tab is one plugin’s own front end.',
        'tangible-wp-appearance'
      )}
    >
      <div className="tangible-appearance-preview">
        {(previews.length > 1 || darkMode) && (
          <div className="tangible-appearance-preview__controls">
            {previews.length > 1 && (
              <SegmentedControl
                variant="pill"
                size="md"
                value={active.id}
                onValueChange={(id) => setActiveId(String(id))}
                aria-label={__('Preview', 'tangible-wp-appearance')}
              >
                {previews.map((preview) => (
                  <SegmentedControl.Item key={preview.id} value={preview.id}>
                    {preview.label}
                  </SegmentedControl.Item>
                ))}
              </SegmentedControl>
            )}
            {darkMode && (
              <SegmentedControl
                variant="pill"
                size="md"
                value={scheme}
                onValueChange={(next) => setScheme(String(next))}
                aria-label={__('Preview color scheme', 'tangible-wp-appearance')}
                className="tangible-appearance-preview__scheme"
              >
                <SegmentedControl.Item value="light">
                  {__('Light', 'tangible-wp-appearance')}
                </SegmentedControl.Item>
                <SegmentedControl.Item value="dark">
                  {__('Dark', 'tangible-wp-appearance')}
                </SegmentedControl.Item>
              </SegmentedControl>
            )}
          </div>
        )}
        <style>{css}</style>
        {/* Two elements on purpose. The outer is the panel's chrome — border,
            radius, clipping — in the ADMIN's tokens; the inner is the stage,
            where the draft's tokens apply. One element would paint its own
            frame with the preview's radius: pick Pill Shaped and the frame
            itself turns into a pill. */}
        <div className="tangible-appearance-preview__frame">
          <div
            key={active.id}
            id={frameId}
            ref={frameRef}
            className="tui-interface tangible-appearance-preview__stage"
            // A front-end island: the editor kit's wp-admin theme (control
            // heights, 13px type, 2px radii, switch metrics…) steps around
            // anything under this marker, so the stage shows the front end,
            // not WordPress chrome. See _wp-admin-theme.scss.
            data-tangible-frontend=""
            // TUI's own dark tokens for everything the draft doesn't cover.
            data-theme={scheme}
            // Server-rendered by the plugin that registered it; see PreviewRegistry.
            dangerouslySetInnerHTML={{ __html: active.html }}
          />
        </div>
      </div>
    </SettingsRow>
  );
}
