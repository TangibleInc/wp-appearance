import { previewCss, previewStyle } from '../preview-style';
import { withFocusRing, withLadderBase, withNeutral } from '../theme-draft';

const EMPTY = { version: 1 };

describe('previewStyle', () => {
  it('sets every colour token the panel edits, at TUI’s default when the draft is silent', () => {
    const style = previewStyle(EMPTY);

    expect(style['--tui-theme-primary-base']).toBe('#2942d1');
    expect(style['--tui-theme-danger-subtlest']).toBe('#fce3e5');
    expect(style['--tui-color-bg']).toBe('#ffffff');
    expect(style['--tui-color-fg-on-accent']).toBe('#ffffff');
    expect(style['--tui-focus-ring-color']).toBe('#2563eb');
    // 6 ladders × 7 rungs + 13 neutrals + focus ring
    expect(Object.keys(style)).toHaveLength(6 * 7 + 13 + 1);
  });

  it('applies the draft over the defaults', () => {
    const draft = withFocusRing(
      withNeutral(withLadderBase(EMPTY, 'primary', '#7c3aed'), 'bg', '#000000'),
      '#f59e0b'
    );
    const style = previewStyle(draft);

    expect(style['--tui-theme-primary-base']).toBe('#7c3aed');
    expect(style['--tui-theme-primary-subtlest']).not.toBe('#e2e9ff');
    expect(style['--tui-color-bg']).toBe('#000000');
    expect(style['--tui-color-bg-surface']).toBe('#fafafa');
    expect(style['--tui-focus-ring-color']).toBe('#f59e0b');
  });

  it('prints layout as deltas only, the emitter’s way', () => {
    expect(previewStyle(EMPTY)['--tui-spacing-base']).toBeUndefined();

    const style = previewStyle({
      version: 1,
      layout: { spacing_base: 5, base_font_size: 18, border_width: 2, radius: { md: 6 } },
    });
    expect(style['--tui-spacing-base']).toBe('5px');
    expect(style['--tui-typography-size-multiplier']).toBe('calc(18px / 16)');
    expect(style['--tui-border-width']).toBe('2px');
    expect(style['--tui-radius-md']).toBe('6px');
    expect(style['--tui-border-width-bold']).toBeUndefined();
  });

  /**
   * The plugins' markup nests its own .tui-interface roots, on which TUI
   * re-declares every role; the rule must reach those too, and outrank
   * the admin theme's `.wp-admin .tui-interface`.
   */
  it('scopes the stylesheet to the frame AND every interface inside it', () => {
    const css = previewCss(withNeutral(EMPTY, 'bg', '#000000'), 'preview-1');
    expect(css.startsWith('#preview-1, #preview-1 .tui-interface {\n')).toBe(true);
    expect(css).toContain('  --tui-color-bg: #000000;');
    expect(css).toContain('  --tui-theme-primary-base: #2942d1;');
    expect(css.trim().endsWith('}')).toBe(true);
  });

  it('escapes colons inside an id and refuses an id that is not a selector', () => {
    expect(previewCss(EMPTY, 'r:1:').startsWith('#r\\:1\\:, #r\\:1\\: .tui-interface')).toBe(true);
    // useId's raw ":r1:" has no leading letter — the component strips the
    // colons and prefixes before asking, so this is the guard, not the path.
    expect(() => previewCss(EMPTY, ':r1:')).toThrow();
    expect(() => previewCss(EMPTY, 'x"] body{}')).toThrow();
  });

  /**
   * The draft is seeded from the stored option, which anything with
   * update_option() can write. A value that fails the colour grammar is
   * dropped at the print boundary, never interpolated into the stylesheet.
   */
  it('drops a stored colour that could break out of the rule', () => {
    const tampered = {
      version: 1,
      colors: {
        neutral: { bg: '#fff}} body{display:none', fg: '#111' },
        primary: { mode: 'custom', ladder: { base: 'url(javascript:alert(1))', soft: '#7b93ff' } },
      },
    };
    const style = previewStyle(tampered);
    expect(style['--tui-color-bg']).toBeUndefined();
    expect(style['--tui-color-fg']).toBe('#111');
    expect(style['--tui-theme-primary-base']).toBeUndefined();
    expect(style['--tui-theme-primary-soft']).toBe('#7b93ff');

    const css = previewCss(tampered, 'frame');
    expect(css).not.toContain('display:none');
    expect(css).not.toContain('javascript:');
  });

  it('ignores a layout value that is not a number', () => {
    const style = previewStyle({
      version: 1,
      layout: { spacing_base: '5; } body {', radius: { xs: 'no' } },
    });
    expect(style['--tui-spacing-base']).toBeUndefined();
    expect(style['--tui-radius-xs']).toBeUndefined();
  });
});
