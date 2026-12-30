import { TUI_DARK_DEFAULTS, TUI_DEFAULTS } from '../defaults';
import { RUNGS } from '../ladder';
import { previewStyle } from '../preview-style';
import {
  appliedTheme,
  defaultsWith,
  prefersThemeColors,
  withThemeColorsPreferred,
} from '../theme-colors';
import { effectiveLadder, withLadderBase, withLadderMode, withNeutral } from '../theme-draft';

const EMPTY = { version: 1 };
const ladder = (hex) => ({
  mode: 'custom',
  ladder: Object.fromEntries(RUNGS.map((rung) => [rung, hex])),
});
const THEME = {
  name: 'Example',
  colors: { primary: ladder('#0a7a3c'), neutral: { bg: '#fffaf0' }, focus_ring: '#0a7a3c' },
  colors_dark: { primary: ladder('#1c9a52'), neutral: { bg: '#101a14' } },
};
const prefer = (theme) => withThemeColorsPreferred(theme, true);

describe('the preference', () => {
  it('is stored only when on', () => {
    expect(prefersThemeColors(EMPTY)).toBe(false);
    expect(prefer(EMPTY)).toEqual({ version: 1, prefer_theme_colors: true });
    expect(withThemeColorsPreferred(prefer(EMPTY), false)).toEqual(EMPTY);
  });
});

describe('defaultsWith', () => {
  it('shows the theme’s colours where it has them, and TUI’s elsewhere', () => {
    const defaults = defaultsWith(THEME);
    expect(defaults.ladders.primary.base).toBe('#0a7a3c');
    expect(defaults.ladders.danger).toBe(TUI_DEFAULTS.ladders.danger);
    expect(defaults.neutral.bg).toBe('#fffaf0');
    expect(defaults.neutral.fg).toBe(TUI_DEFAULTS.neutral.fg);
    expect(defaultsWith(null)).toBe(TUI_DEFAULTS);
  });

  it('is where custom shades start from', () => {
    const custom = withLadderMode(EMPTY, 'primary', 'custom', defaultsWith(THEME));
    expect(effectiveLadder(custom, 'primary').rungs.strong).toBe('#0a7a3c');
  });
});

describe('appliedTheme', () => {
  const style = (draft, scheme) => previewStyle(appliedTheme(draft, THEME), scheme);

  it('fills in from the theme, in both schemes', () => {
    expect(style(EMPTY)['--tui-theme-primary-base']).toBe('#0a7a3c');
    expect(style(EMPTY, 'dark')['--tui-theme-primary-base']).toBe('#1c9a52');
    expect(style(EMPTY, 'dark')['--tui-color-bg']).toBe('#101a14');
    expect(style(EMPTY, 'dark')['--tui-color-fg']).toBe(TUI_DARK_DEFAULTS.neutral.fg);
  });

  it('lets the draft win, with its own dark half', () => {
    const draft = withNeutral(withLadderBase(EMPTY, 'primary', '#7c3aed'), 'bg', '#eeeeee');
    expect(style(draft)['--tui-theme-primary-base']).toBe('#7c3aed');
    expect(style(draft)['--tui-color-bg']).toBe('#eeeeee');
    expect(style(draft, 'dark')['--tui-theme-primary-base']).not.toBe('#1c9a52');
  });

  it('lets the theme win when preferred, and keeps what it doesn’t have', () => {
    const draft = prefer(
      withLadderBase(withLadderBase(EMPTY, 'primary', '#7c3aed'), 'danger', '#b00020')
    );
    expect(style(draft)['--tui-theme-primary-base']).toBe('#0a7a3c');
    expect(style(draft, 'dark')['--tui-theme-primary-base']).toBe('#1c9a52');
    expect(style(draft)['--tui-theme-danger-base']).toBe('#b00020');
  });

  it('takes a ladder’s two halves from the same side', () => {
    const lightOnly = { ...THEME, colors_dark: {} };
    const draft = prefer(withLadderBase(EMPTY, 'primary', '#7c3aed'));
    expect(appliedTheme(draft, lightOnly).colors_dark.primary).toBeUndefined();
  });

  it('ignores the preference when the theme has no colours', () => {
    const draft = prefer(withLadderBase(EMPTY, 'primary', '#7c3aed'));
    expect(appliedTheme(draft, null).colors.primary.base).toBe('#7c3aed');
  });
});
