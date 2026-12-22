import { oklchToRgb, oklchToRgbInGamut, parseHex, rgbToOklch, toHex } from '../color-math';

describe('parseHex', () => {
  it('reads every hex length and normalises to 0..1 channels', () => {
    expect(parseHex('#fff')).toEqual({ r: 1, g: 1, b: 1, a: 1 });
    expect(parseHex('#000f')).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseHex('#2942d1')).toEqual({ r: 41 / 255, g: 66 / 255, b: 209 / 255, a: 1 });
    expect(parseHex('#00000080').a).toBeCloseTo(128 / 255);
  });

  it('refuses anything that is not hex', () => {
    expect(parseHex('rgb(0,0,0)')).toBeNull();
    expect(parseHex('#12')).toBeNull();
    expect(parseHex(undefined)).toBeNull();
  });
});

describe('OKLCH round trip', () => {
  it.each(['#2942d1', '#008a20', '#d63638', '#996800', '#6b7280', '#ffffff', '#000000'])(
    'round-trips %s within a rounding step',
    (hex) => {
      const rgb = parseHex(hex);
      const back = toHex(oklchToRgbInGamut(rgbToOklch(rgb)));
      const a = parseHex(back);
      expect(Math.abs(a.r - rgb.r)).toBeLessThan(2 / 255);
      expect(Math.abs(a.g - rgb.g)).toBeLessThan(2 / 255);
      expect(Math.abs(a.b - rgb.b)).toBeLessThan(2 / 255);
    }
  );

  it('matches the published OKLab reference for white', () => {
    const { L, C } = rgbToOklch({ r: 1, g: 1, b: 1 });
    expect(L).toBeCloseTo(1, 3);
    expect(C).toBeLessThan(1e-4);
  });

  /**
   * TUI clamps channels, so a naive conversion of an out-of-gamut colour
   * comes back at the wrong lightness (clipping brightens a saturated
   * green). The gamut-aware version keeps L and H and lets chroma go.
   */
  it('gives up chroma, not lightness, when out of gamut', () => {
    const clipped = rgbToOklch(oklchToRgb({ L: 0.6, C: 0.4, H: 145 }));
    expect(Math.abs(clipped.L - 0.6)).toBeGreaterThan(0.01);

    const fitted = rgbToOklch(oklchToRgbInGamut({ L: 0.6, C: 0.4, H: 145 }));
    expect(fitted.L).toBeCloseTo(0.6, 2);
    expect(Math.abs(fitted.H - 145)).toBeLessThan(2);
    expect(fitted.C).toBeLessThan(0.4);
  });
});

describe('toHex', () => {
  it('is lowercase six-digit whatever TUI’s formatter prefers', () => {
    expect(toHex({ r: 41 / 255, g: 66 / 255, b: 209 / 255 })).toBe('#2942d1');
    expect(toHex({ r: 1.2, g: -0.1, b: 0.5 })).toBe('#ff0080');
  });
});
