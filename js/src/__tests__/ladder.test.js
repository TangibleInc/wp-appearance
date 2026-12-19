import { parseHex, rgbToOklch } from '../color-math';
import { deriveLadder, isCompleteLadder, RUNGS } from '../ladder';

const L = (hex) => rgbToOklch(parseHex(hex)).L;
const H = (hex) => rgbToOklch(parseHex(hex)).H;

describe('deriveLadder', () => {
  it('returns all seven rungs with the base kept verbatim', () => {
    const ladder = deriveLadder('#2942d1');
    expect(Object.keys(ladder)).toEqual(RUNGS);
    expect(ladder.base).toBe('#2942d1');
    expect(isCompleteLadder(ladder)).toBe(true);
  });

  it('is monotonic in lightness, darkest first', () => {
    for (const base of ['#2942d1', '#008a20', '#d63638', '#996800', '#7c3aed']) {
      const ladder = deriveLadder(base);
      const lightness = RUNGS.map((rung) => L(ladder[rung]));
      for (let i = 1; i < lightness.length; i++) {
        expect(lightness[i]).toBeGreaterThan(lightness[i - 1]);
      }
    }
  });

  it('holds the hue', () => {
    const ladder = deriveLadder('#2942d1');
    const baseHue = H('#2942d1');
    for (const rung of RUNGS) {
      // Wrap-safe angular distance.
      const delta = Math.abs(((H(ladder[rung]) - baseHue + 540) % 360) - 180);
      expect(delta).toBeLessThan(6);
    }
  });

  /**
   * The shape is TUI's own: fed TUI's blue base, the derived rungs should
   * land near the hand-authored palette they were measured from. Loose on
   * purpose — a family resemblance, not a reproduction.
   */
  it('lands near TUI’s blue palette from TUI’s blue base', () => {
    const tui = {
      strongest: '#090949',
      stronger: '#1b2398',
      strong: '#1d35b4',
      soft: '#7b93ff',
      subtle: '#c7d6ff',
      subtlest: '#e2e9ff',
    };
    const ladder = deriveLadder('#2942d1');
    for (const [rung, hex] of Object.entries(tui)) {
      expect(Math.abs(L(ladder[rung]) - L(hex))).toBeLessThan(0.06);
    }
  });

  it('keeps a very light base from inverting', () => {
    const ladder = deriveLadder('#f5f5f5');
    expect(L(ladder.subtlest)).toBeGreaterThan(L(ladder.base));
    expect(L(ladder.strongest)).toBeLessThan(L(ladder.base));
  });

  it('handles an achromatic base', () => {
    const ladder = deriveLadder('#6b7280');
    expect(isCompleteLadder(ladder)).toBe(true);
    expect(L(ladder.subtlest)).toBeGreaterThan(0.9);
  });

  it('answers null for a non-hex base', () => {
    expect(deriveLadder('blue')).toBeNull();
  });
});
