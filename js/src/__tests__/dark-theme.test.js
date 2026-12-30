import { parseHex, rgbToOklch } from '../color-math';
import { contrastRatio } from '../contrast';
import { completeDark, deriveDarkLadder, effectiveDarkColors, lacksDark } from '../dark-theme';
import { LADDERS, TUI_DARK_DEFAULTS, TUI_DEFAULTS } from '../defaults';
import { RUNGS } from '../ladder';
import { previewCss, previewStyle } from '../preview-style';
import {
  withFocusRing,
  withLadderBase,
  withLadderMode,
  withNeutral,
  withoutLadder,
} from '../theme-draft';

const EMPTY = { version: 1 };
const { neutral } = TUI_DARK_DEFAULTS;
const SURFACES = [neutral.bg, neutral.bg_surface, neutral.bg_muted, neutral.bg_elevated];
const worst = (hex) => Math.min(...SURFACES.map((surface) => contrastRatio(hex, surface)));
const lightness = (hex) => rgbToOklch(parseHex(hex)).L;

// Every hue at three saturations and lightnesses, plus the extremes.
const BASES = ['#000000', '#ffffff', '#808080', '#ffd400', '#0000ff'];
for (let r = 0; r <= 255; r += 51) {
  for (let g = 0; g <= 255; g += 51) {
    for (let b = 0; b <= 255; b += 51) {
      BASES.push(`#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`);
    }
  }
}

describe('TUI_DARK_DEFAULTS', () => {
  it('reads TUI’s dark palette, and the text on each base', () => {
    expect(TUI_DARK_DEFAULTS.ladders.primary.base).toBe('#3858e9');
    expect(neutral.bg).toBe('#0c121f');
    expect(TUI_DARK_DEFAULTS.focus_ring).toBe('#3858e9');
    expect(TUI_DARK_DEFAULTS.on_base.primary).toBe('#ffffff');
    for (const name of ['secondary', 'success', 'warning', 'danger']) {
      expect(TUI_DARK_DEFAULTS.on_base[name]).toBe('#0c121f');
    }
  });
});

describe('deriveDarkLadder', () => {
  it.each(LADDERS)('is legible for any %s', (name) => {
    const failures = [];
    for (const hex of BASES) {
      const ladder = deriveDarkLadder(name, hex);
      const onBase = TUI_DARK_DEFAULTS.on_base[name];
      const check = (what, ratio, minimum) => {
        if (!(ratio >= minimum)) failures.push(`${hex} ${what} ${ratio}`);
      };
      check('text on base', contrastRatio(ladder.base, onBase), 4.5);
      check('base on surfaces', worst(ladder.base), 3);
      for (const rung of ['strong', 'stronger', 'strongest']) {
        check(`${rung} as text`, worst(ladder[rung]), 4.5);
      }
      check('strongest on subtle', contrastRatio(ladder.strongest, ladder.subtle), 4.5);
      if (name === 'primary' || name === 'info') {
        check('text on hover', contrastRatio(ladder.soft, onBase), 4.5);
      }
      if (name === 'secondary') {
        check('strongest on soft', contrastRatio(ladder.strongest, ladder.soft), 4.5);
      }
    }
    expect(failures).toEqual([]);
  });

  it('runs from the lightest rung to the darkest', () => {
    for (const name of LADDERS) {
      for (const hex of BASES) {
        const Ls = RUNGS.map((rung) => lightness(deriveDarkLadder(name, hex)[rung]));
        for (let i = 1; i < Ls.length; i++) {
          expect(Ls[i]).toBeLessThanOrEqual(Ls[i - 1] + 0.01);
        }
      }
    }
  });

  it('keeps a brand colour that is already legible', () => {
    expect(deriveDarkLadder('primary', '#7c3aed').base).toBe('#7c3aed');
    expect(deriveDarkLadder('success', '#00ba37').base).toBe('#00ba37');
  });

  it('lands near TUI’s own dark ladder from TUI’s light base', () => {
    const ladder = deriveDarkLadder('primary', TUI_DEFAULTS.ladders.primary.base);
    for (const rung of RUNGS) {
      const own = lightness(TUI_DARK_DEFAULTS.ladders.primary[rung]);
      expect(Math.abs(lightness(ladder[rung]) - own)).toBeLessThan(0.07);
    }
  });

  it('works with dark text on accents, and still answers when no lightness suits the text', () => {
    const yellow = deriveDarkLadder('primary', '#ffd400', '#111111');
    expect(yellow.base).toBe('#ffd400');
    expect(contrastRatio(yellow.soft, '#111111')).toBeGreaterThanOrEqual(4.5);

    const mid = deriveDarkLadder('primary', '#ffd400', '#777777');
    expect(Object.keys(mid)).toEqual(RUNGS);
    expect(worst(mid.base)).toBeGreaterThanOrEqual(3);
  });

  it('answers null for a base that is not hex', () => {
    expect(deriveDarkLadder('primary', 'rgb(1 2 3)')).toBeNull();
  });
});

describe('completeDark', () => {
  it('leaves a theme without brand colours alone', () => {
    expect(completeDark(EMPTY)).toEqual(EMPTY);
    const neutrals = withNeutral(EMPTY, 'bg', '#fff8f0');
    expect(completeDark(neutrals)).toEqual(neutrals);
    expect(lacksDark(neutrals)).toBe(false);
  });

  it('adds only the ladders the light theme overrides', () => {
    const dark = completeDark(withLadderBase(EMPTY, 'primary', '#7c3aed')).colors_dark;
    expect(Object.keys(dark)).toEqual(['primary']);
    expect(dark.primary).toMatchObject({ mode: 'derived', base: '#7c3aed' });
  });

  it('follows the light base when it changes, and goes when it is reset', () => {
    const saved = completeDark(withLadderBase(EMPTY, 'primary', '#7c3aed'));
    const changed = completeDark(withLadderBase(saved, 'primary', '#be123c'));
    expect(changed).toEqual(completeDark(withLadderBase(EMPTY, 'primary', '#be123c')));
    expect(completeDark(withoutLadder(saved, 'primary'))).toEqual(EMPTY);
  });

  it('derives from the base of a custom light ladder', () => {
    const custom = withLadderMode(withLadderBase(EMPTY, 'primary', '#7c3aed'), 'primary', 'custom');
    expect(completeDark(custom).colors_dark.primary.ladder.base).toBe('#7c3aed');
  });

  it('never touches a custom dark ladder', () => {
    const own = { mode: 'custom', ladder: { base: '#abcdef' } };
    const theme = { ...withLadderBase(EMPTY, 'primary', '#7c3aed'), colors_dark: { primary: own } };
    expect(completeDark(theme).colors_dark.primary).toBe(own);
    expect(completeDark(withoutLadder(theme, 'primary')).colors_dark.primary).toBe(own);
  });

  it('carries the text on accents over, and derives primary for it', () => {
    const theme = withNeutral(
      withLadderBase(EMPTY, 'primary', '#ffd400'),
      'fg_on_accent',
      '#111111'
    );
    const dark = completeDark(theme).colors_dark;
    expect(dark.neutral).toEqual({ fg_on_accent: '#111111' });
    expect(dark.primary.ladder.base).toBe('#ffd400');
  });

  it('keeps a stored dark ring until the light one is edited', () => {
    const ring = completeDark(withFocusRing(EMPTY, '#1e3a8a'));
    expect(worst(ring.colors_dark.focus_ring)).toBeGreaterThanOrEqual(3);

    const own = { ...ring, colors_dark: { focus_ring: '#ffffff' } };
    expect(completeDark(own).colors_dark.focus_ring).toBe('#ffffff');
    expect(completeDark(withFocusRing(own, '#f59e0b')).colors_dark.focus_ring).toBe('#f59e0b');
    expect(completeDark(withFocusRing(own, null))).toEqual(EMPTY);
  });

  it('is stable, so a saved theme lacks nothing', () => {
    const theme = withFocusRing(withLadderBase(EMPTY, 'primary', '#7c3aed'), '#1e3a8a');
    expect(lacksDark(theme)).toBe(true);
    const complete = completeDark(theme);
    expect(lacksDark(complete)).toBe(false);
    expect(completeDark(complete)).toEqual(complete);
  });

  it('doesn’t ask for a save that could not help', () => {
    const theme = { version: 1, colors: { primary: { mode: 'custom', base: 'rgb(1 2 3)' } } };
    expect(lacksDark(theme)).toBe(false);
  });
});

describe('the dark preview', () => {
  it('shows TUI’s dark defaults with the derived colours over them', () => {
    const draft = completeDark(
      withNeutral(withLadderBase(EMPTY, 'primary', '#7c3aed'), 'bg', '#fff8f0')
    );
    const style = previewStyle(draft, 'dark');
    expect(style['--tui-color-bg']).toBe('#0c121f');
    expect(style['--tui-theme-primary-base']).toBe('#7c3aed');
    expect(style['--tui-theme-danger-base']).toBe(TUI_DARK_DEFAULTS.ladders.danger.base);
    expect(effectiveDarkColors(EMPTY).focus_ring).toBe('#3858e9');
    expect(previewCss(draft, 'frame', 'dark')).toContain('--tui-color-bg: #0c121f;');
  });
});
