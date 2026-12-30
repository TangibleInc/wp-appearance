import {
  createInterpolateElement,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Accordion, Button, Icon, Notice, useToast } from '@tangible/ui';
// By path — see mount.js for why not the kit's index.
import { saveTheme } from '../api';
import { completeDark, lacksDark } from '../dark-theme';
import { appliedTheme } from '../theme-colors';
import { ColorsSection } from './colors-section';
import { LayoutSection } from './layout-section';
import { PreviewSection } from './preview-section';

const EMPTY_THEME = { version: 1 };

/**
 * The canonical Appearance page: intro, collapsible sections, save.
 *
 * The draft is the stored theme's sparse shape, edited in place and PUT
 * whole on save. "Dirty" is the draft differing from what was last stored;
 * discarding is going back to it. Validation errors from the server come
 * back keyed by dotted path and are handed down to the control they name.
 *
 * The dark half is derived as the theme is saved, so it is never an edit of
 * its own. That happens whether or not the dark mode settings show; when they
 * do, a theme saved before it existed can be saved as it stands.
 *
 * @param {Object}  props
 * @param {Object}  [props.initialTheme] the stored theme, preloaded by PHP
 * @param {string}  [props.docsUrl]
 * @param {Array}   [props.previews]     each plugin's preview content, from PreviewRegistry
 * @param {boolean} [props.darkMode]     show the dark mode settings (the tangible_appearance_dark_mode filter)
 * @param {Object}  [props.themeColors]  the WordPress theme's own colours, with its name and edit_url (the tangible_appearance_theme_colors filter)
 */
export function AppearancePage({
  initialTheme,
  docsUrl,
  previews = [],
  darkMode = false,
  themeColors = null,
}) {
  const { toast } = useToast();
  const [saved, setSaved] = useState(() => initialTheme ?? EMPTY_THEME);
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(null);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  const missingDark = useMemo(() => darkMode && lacksDark(saved), [darkMode, saved]);

  const applied = useMemo(() => appliedTheme(draft, themeColors), [draft, themeColors]);

  const update = useCallback((transform) => setDraft((current) => transform(current)), []);

  // A draft is easy to lose to a stray navigation, and there is no
  // autosave here by design.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const handleSave = async () => {
    setSaving(true);
    setErrors({});
    setFailure(null);
    try {
      const stored = await saveTheme(completeDark(draft));
      setSaved(stored);
      setDraft(stored);
      toast({ description: __('Appearance saved.', 'tangible-wp-appearance') });
    } catch (error) {
      const fieldErrors = error?.data?.errors;
      if (fieldErrors && typeof fieldErrors === 'object') {
        setErrors(fieldErrors);
        setFailure(
          __(
            'Some values could not be saved. Check the highlighted fields.',
            'tangible-wp-appearance'
          )
        );
      } else {
        setFailure(
          error?.message || __('The appearance could not be saved.', 'tangible-wp-appearance')
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(saved);
    setErrors({});
    setFailure(null);
  };

  return (
    <div className="tangible-appearance">
      <section className="tangible-appearance__panel tangible-appearance__intro">
        <h2 className="tangible-appearance__intro-title">
          {__('Appearance Settings', 'tangible-wp-appearance')}
        </h2>
        <p className="tangible-appearance__intro-text">
          {__(
            'One look for every Tangible plugin on this site. Only what you change is stored; everything else keeps its default.',
            'tangible-wp-appearance'
          )}{' '}
          {docsUrl &&
            createInterpolateElement(
              __(
                'For more information on these settings, <a>see our documentation.</a>',
                'tangible-wp-appearance'
              ),
              // eslint-disable-next-line jsx-a11y/anchor-has-content
              { a: <a href={docsUrl} /> }
            )}
        </p>
      </section>

      <Accordion
        type="multiple"
        defaultValue={['preview', 'colors', 'layout']}
        variant="card"
        className="tangible-appearance__sections"
      >
        {previews.length > 0 && (
          <Accordion.Item value="preview" headingLevel={2} className="tangible-appearance__section">
            <Accordion.Trigger>{__('Preview', 'tangible-wp-appearance')}</Accordion.Trigger>
            <Accordion.Panel>
              <PreviewSection previews={previews} theme={applied} darkMode={darkMode} />
            </Accordion.Panel>
          </Accordion.Item>
        )}
        <Accordion.Item value="colors" headingLevel={2} className="tangible-appearance__section">
          <Accordion.Trigger>{__('Colors', 'tangible-wp-appearance')}</Accordion.Trigger>
          <Accordion.Panel>
            <ColorsSection
              draft={draft}
              applied={applied}
              themeColors={themeColors}
              onChange={update}
              errors={errors}
            />
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="layout" headingLevel={2} className="tangible-appearance__section">
          <Accordion.Trigger>
            {__('Layout and Typography', 'tangible-wp-appearance')}
          </Accordion.Trigger>
          <Accordion.Panel>
            <LayoutSection draft={draft} onChange={update} errors={errors} />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>

      {missingDark && (
        <Notice theme="info" size="sm" announce="off" className="tangible-appearance__missing-dark">
          <Notice.Head
            icon={<Icon name="info" size="md" />}
            title={__(
              'Your colors don’t apply in dark mode yet. Save to add dark versions of them.',
              'tangible-wp-appearance'
            )}
          />
        </Notice>
      )}

      {failure && (
        <Notice
          theme="danger"
          size="sm"
          announce="assertive"
          className="tangible-appearance__failure"
        >
          <Notice.Head icon={<Icon name="alert-circle-solid" size="md" />} title={failure} />
        </Notice>
      )}

      <div className="tangible-appearance__actions">
        <Button theme="primary" onClick={handleSave} disabled={(!dirty && !missingDark) || saving}>
          {saving
            ? __('Saving…', 'tangible-wp-appearance')
            : __('Save Settings', 'tangible-wp-appearance')}
        </Button>
        {dirty && !saving && (
          <Button variant="ghost" onClick={handleDiscard}>
            {__('Discard changes', 'tangible-wp-appearance')}
          </Button>
        )}
      </div>
    </div>
  );
}
