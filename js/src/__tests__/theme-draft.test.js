import { RUNGS } from '../ladder';
import {
  effectiveColors,
  effectiveLadder,
  setAt,
  unsetAt,
  withFocusRing,
  withLadderBase,
  withLadderMode,
  withLadderRung,
  withNeutral,
  withoutLadder,
} from '../theme-draft';

const EMPTY = { version: 1 };

describe('setAt / unsetAt', () => {
  it('sets deep paths immutably', () => {
    const next = setAt(EMPTY, ['colors', 'neutral', 'bg'], '#fff');
    expect(next).toEqual({ version: 1, colors: { neutral: { bg: '#fff' } } });
    expect(EMPTY).toEqual({ version: 1 });
  });

  it('prunes emptied branches but never version', () => {
    const theme = { version: 1, colors: { neutral: { bg: '#fff' }, focus_ring: '#000' } };
    const one = unsetAt(theme, ['colors', 'neutral', 'bg']);
    expect(one).toEqual({ version: 1, colors: { focus_ring: '#000' } });
    const two = unsetAt(one, ['colors', 'focus_ring']);
    expect(two).toEqual({ version: 1 });
  });

  it('is a no-op for a path that is not there', () => {
    expect(unsetAt(EMPTY, ['colors', 'neutral', 'bg'])).toBe(EMPTY);
  });
});

describe('ladders', () => {
  it('an untouched ladder is TUI’s default in derived mode', () => {
    const ladder = effectiveLadder(EMPTY, 'primary');
    expect(ladder.overridden).toBe(false);
    expect(ladder.mode).toBe('derived');
    expect(ladder.base).toBe('#2942d1');
    expect(ladder.rungs.subtlest).toBe('#e2e9ff');
  });

  it('setting a base stores intent AND the derived cache', () => {
    const next = withLadderBase(EMPTY, 'primary', '#7c3aed');
    const stored = next.colors.primary;
    expect(stored.mode).toBe('derived');
    expect(stored.base).toBe('#7c3aed');
    expect(Object.keys(stored.ladder)).toEqual(RUNGS);
    expect(stored.ladder.base).toBe('#7c3aed');
  });

  it('going custom starts from the rungs currently showing', () => {
    const derived = withLadderBase(EMPTY, 'primary', '#7c3aed');
    const custom = withLadderMode(derived, 'primary', 'custom');
    expect(custom.colors.primary.mode).toBe('custom');
    expect(custom.colors.primary.ladder).toEqual(derived.colors.primary.ladder);
  });

  it('going custom on an untouched ladder seeds it from TUI’s defaults', () => {
    const custom = withLadderMode(EMPTY, 'danger', 'custom');
    expect(custom.colors.danger.ladder.base).toBe('#d63638');
    expect(custom.colors.danger.ladder.subtlest).toBe('#fce3e5');
  });

  it('editing a rung switches to custom and leaves the other rungs alone', () => {
    const derived = withLadderBase(EMPTY, 'primary', '#7c3aed');
    const edited = withLadderRung(derived, 'primary', 'soft', '#ff00ff');
    expect(edited.colors.primary.mode).toBe('custom');
    expect(edited.colors.primary.ladder.soft).toBe('#ff00ff');
    expect(edited.colors.primary.ladder.strongest).toBe(derived.colors.primary.ladder.strongest);
  });

  it('a custom base moves only the base rung', () => {
    const custom = withLadderMode(withLadderBase(EMPTY, 'primary', '#7c3aed'), 'primary', 'custom');
    const moved = withLadderBase(custom, 'primary', '#ff0000');
    expect(moved.colors.primary.ladder.base).toBe('#ff0000');
    expect(moved.colors.primary.ladder.subtlest).toBe(custom.colors.primary.ladder.subtlest);
  });

  it('back to derived re-derives from the base, or clears when there never was one', () => {
    const custom = withLadderRung(
      withLadderBase(EMPTY, 'primary', '#7c3aed'),
      'primary',
      'soft',
      '#ff00ff'
    );
    const derived = withLadderMode(custom, 'primary', 'derived');
    expect(derived.colors.primary.mode).toBe('derived');
    expect(derived.colors.primary.ladder.soft).not.toBe('#ff00ff');

    const seeded = withLadderMode(EMPTY, 'danger', 'custom');
    expect(withLadderMode(seeded, 'danger', 'derived')).toEqual(EMPTY);
  });

  it('reset removes the ladder and prunes colors when empty', () => {
    expect(withoutLadder(withLadderBase(EMPTY, 'primary', '#7c3aed'), 'primary')).toEqual(EMPTY);
  });

  it('completes a hand-assembled custom ladder from the defaults for display', () => {
    const theme = {
      version: 1,
      colors: { danger: { mode: 'custom', ladder: { base: '#ff0000' } } },
    };
    const ladder = effectiveLadder(theme, 'danger');
    expect(ladder.rungs.base).toBe('#ff0000');
    expect(ladder.rungs.subtlest).toBe('#fce3e5');
    expect(ladder.base).toBe('#ff0000');
  });
});

describe('neutrals and focus ring', () => {
  it('set and reset', () => {
    const set = withNeutral(EMPTY, 'bg_surface', '#fafafa');
    expect(set.colors.neutral.bg_surface).toBe('#fafafa');
    expect(withNeutral(set, 'bg_surface', null)).toEqual(EMPTY);
    expect(withFocusRing(withFocusRing(EMPTY, '#000'), null)).toEqual(EMPTY);
  });

  it('ignores an unknown role', () => {
    expect(withNeutral(EMPTY, 'bg_sparkly', '#fff')).toBe(EMPTY);
  });
});

describe('effectiveColors', () => {
  it('is TUI’s defaults with the draft applied', () => {
    const theme = withFocusRing(withNeutral(EMPTY, 'bg', '#000'), '#fff');
    const colors = effectiveColors(theme);
    expect(colors.neutral.bg).toBe('#000');
    expect(colors.neutral.fg).toBe('#111928');
    expect(colors.focus_ring).toBe('#fff');
    expect(colors.ladders.primary.base).toBe('#2942d1');
  });
});
