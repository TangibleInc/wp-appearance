import {
  effectiveLayout,
  PILL_STEPS,
  radiusForPreset,
  withLayoutNumber,
  withoutRadius,
  withRadiusPreset,
  withRadiusStep,
} from '../theme-draft';

const EMPTY = { version: 1 };

describe('effectiveLayout', () => {
  it('is TUI’s scale with nothing overridden on an empty theme', () => {
    const layout = effectiveLayout(EMPTY);
    expect(layout.spacing_base).toBe(4);
    expect(layout.base_font_size).toBe(16);
    expect(layout.border_width).toBe(1);
    expect(layout.border_width_bold).toBe(2);
    expect(layout.radius_preset).toBe('rounded');
    expect(layout.radius).toEqual({ xs: 2, sm: 4, md: 8, lg: 12, xl: 16 });
    expect(Object.values(layout.overridden).every((v) => v === false)).toBe(true);
  });
});

describe('withLayoutNumber', () => {
  it('sets, resets and prunes', () => {
    const set = withLayoutNumber(EMPTY, 'spacing_base', 5);
    expect(set.layout.spacing_base).toBe(5);
    expect(effectiveLayout(set).overridden.spacing_base).toBe(true);
    expect(withLayoutNumber(set, 'spacing_base', null)).toEqual(EMPTY);
  });

  it('refuses unknown keys and non-numbers', () => {
    expect(withLayoutNumber(EMPTY, 'gutter', 5)).toBe(EMPTY);
    expect(withLayoutNumber(EMPTY, 'spacing_base', '5')).toBe(EMPTY);
    expect(withLayoutNumber(EMPTY, 'spacing_base', NaN)).toBe(EMPTY);
  });
});

describe('radius presets', () => {
  it('squared is zero everywhere', () => {
    expect(radiusForPreset('squared')).toEqual({ xs: 0, sm: 0, md: 0, lg: 0, xl: 0 });
  });

  it('rounded keeps TUI’s ratios around the medium step', () => {
    expect(radiusForPreset('rounded', 8)).toEqual({ xs: 2, sm: 4, md: 8, lg: 12, xl: 16 });
    expect(radiusForPreset('rounded', 12)).toEqual({ xs: 3, sm: 6, md: 12, lg: 18, xl: 24 });
    expect(radiusForPreset('rounded', 6)).toEqual({ xs: 1.5, sm: 3, md: 6, lg: 9, xl: 12 });
  });

  /**
   * A pill is a radius of at least half the control's height — 24px covers
   * TUI's tallest control (48px) — and NOT 9999px: textareas, notices and
   * cards fall back to the same medium step, and 9999px on a box taller
   * than a line is a blob.
   */
  it('pill rounds the controls to half their height, never to 9999', () => {
    expect(radiusForPreset('pill')).toEqual(PILL_STEPS);
    expect(PILL_STEPS.md).toBe(24);
    expect(Math.max(...Object.values(PILL_STEPS))).toBeLessThan(100);
    expect(radiusForPreset('pill').lg).toBeUndefined();
  });

  it('custom resolves to nothing — the author’s own steps', () => {
    expect(radiusForPreset('custom')).toBeNull();
  });

  it('choosing a preset stores intent AND the literal steps PHP emits', () => {
    const theme = withRadiusPreset(EMPTY, 'rounded', 12);
    expect(theme.layout.radius_preset).toBe('rounded');
    expect(theme.layout.radius.md).toBe(12);
    expect(theme.layout.radius.xl).toBe(24);
  });

  it('rounded after squared or pill starts from TUI’s medium, not the previous preset’s', () => {
    const fromSquared = withRadiusPreset(withRadiusPreset(EMPTY, 'squared'), 'rounded');
    expect(fromSquared.layout.radius).toEqual({ xs: 2, sm: 4, md: 8, lg: 12, xl: 16 });

    const fromPill = withRadiusPreset(withRadiusPreset(EMPTY, 'pill'), 'rounded');
    expect(fromPill.layout.radius.md).toBe(8);
    expect(fromPill.layout.radius.xl).toBe(16);

    // But Rounded → Rounded (the slider) keeps the chosen medium.
    const slid = withRadiusPreset(withRadiusPreset(EMPTY, 'rounded', 12), 'rounded');
    expect(slid.layout.radius.md).toBe(12);
  });

  it('going custom starts from the steps currently showing', () => {
    const rounded = withRadiusPreset(EMPTY, 'rounded', 12);
    const custom = withRadiusPreset(rounded, 'custom');
    expect(custom.layout.radius_preset).toBe('custom');
    expect(custom.layout.radius).toEqual(rounded.layout.radius);
  });

  it('editing a step switches to custom and leaves the others', () => {
    const theme = withRadiusStep(withRadiusPreset(EMPTY, 'rounded', 8), 'xl', 20);
    expect(theme.layout.radius_preset).toBe('custom');
    expect(theme.layout.radius.xl).toBe(20);
    expect(theme.layout.radius.md).toBe(8);
  });

  it('reset clears both the preset and the steps, pruning layout when empty', () => {
    expect(withoutRadius(withRadiusPreset(EMPTY, 'pill'))).toEqual(EMPTY);
    const withFont = withLayoutNumber(withRadiusPreset(EMPTY, 'pill'), 'base_font_size', 18);
    expect(withoutRadius(withFont)).toEqual({ version: 1, layout: { base_font_size: 18 } });
  });
});
