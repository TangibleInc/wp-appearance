import { contrastFailures, contrastRatio, NON_TEXT_MINIMUM, TEXT_MINIMUM } from '../contrast';

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#2942d1', '#2942d1')).toBeCloseTo(1);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#2942d1', '#fff')).toBeCloseTo(contrastRatio('#fff', '#2942d1'));
  });

  it('declines to judge translucent colours', () => {
    expect(contrastRatio('#00000080', '#fff')).toBeNull();
    expect(contrastRatio('not a colour', '#fff')).toBeNull();
  });
});

describe('contrastFailures', () => {
  const effective = (overrides = {}) => ({
    ladders: {
      primary: { base: '#2942d1' },
      secondary: { base: '#6b7280' },
      info: { base: '#2942d1' },
      success: { base: '#008a20' },
      warning: { base: '#996800' },
      danger: { base: '#d63638' },
    },
    neutral: {
      bg: '#ffffff',
      bg_surface: '#fafafa',
      fg: '#111928',
      fg_secondary: '#4b5563',
      fg_muted: '#6b7280',
      fg_on_accent: '#ffffff',
      border: '#d1d5db',
      ...overrides.neutral,
    },
    focus_ring: overrides.focus_ring ?? '#2563eb',
  });

  it('is silent on TUI’s defaults — a warning on an untouched theme is noise', () => {
    expect(contrastFailures(effective())).toEqual([]);
  });

  it('flags a pale primary against white text with the text minimum', () => {
    const map = effective();
    map.ladders.primary.base = '#a0b5fe';
    const failure = contrastFailures(map).find((f) => f.id === 'primary-on-accent');
    expect(failure).toBeDefined();
    expect(failure.minimum).toBe(TEXT_MINIMUM);
    expect(failure.ratio).toBeLessThan(TEXT_MINIMUM);
  });

  it('flags a focus ring that vanishes into the page with the non-text minimum', () => {
    const failure = contrastFailures(effective({ focus_ring: '#f0f0f0' })).find(
      (f) => f.id === 'focus-bg'
    );
    expect(failure.minimum).toBe(NON_TEXT_MINIMUM);
  });

  it('skips the pair when either side is translucent', () => {
    const failing = contrastFailures(effective({ neutral: { fg_muted: '#00000080' } })).map(
      (f) => f.id
    );
    expect(failing).not.toContain('fg-muted-bg');
  });
});
