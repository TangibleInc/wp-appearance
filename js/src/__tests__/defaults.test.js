import {
  LADDERS,
  NEUTRAL_ROLES,
  RADIUS_STEPS,
  TUI_DEFAULTS,
  TUI_LAYOUT_DEFAULTS,
  TUI_VERSION,
} from '../defaults';
import { RUNGS } from '../ladder';

describe('TUI_DEFAULTS', () => {
  it('reads every ladder rung and neutral role from the installed TUI', () => {
    for (const name of LADDERS) {
      for (const rung of RUNGS) {
        expect(TUI_DEFAULTS.ladders[name][rung]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const role of NEUTRAL_ROLES) {
      expect(TUI_DEFAULTS.neutral[role]).toMatch(/^#[0-9a-f]{6,8}$/);
    }
    expect(TUI_DEFAULTS.focus_ring).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('agrees with the values TUI’s stylesheet documents', () => {
    expect(TUI_DEFAULTS.ladders.primary.base).toBe('#2942d1');
    expect(TUI_DEFAULTS.neutral.bg).toBe('#ffffff');
    expect(TUI_DEFAULTS.neutral.bg_surface).toBe('#fafafa');
    expect(TUI_DEFAULTS.neutral.bg_overlay).toBe('#00000080');
    expect(TUI_DEFAULTS.focus_ring).toBe('#2563eb');
  });

  it('reads the scale defaults the emitter’s layout tokens override', () => {
    expect(TUI_LAYOUT_DEFAULTS.spacing_base).toBe(4);
    expect(TUI_LAYOUT_DEFAULTS.base_font_size).toBe(16);
    expect(TUI_LAYOUT_DEFAULTS.border_width).toBe(1);
    expect(TUI_LAYOUT_DEFAULTS.border_width_bold).toBe(2);
    expect(RADIUS_STEPS.map((step) => TUI_LAYOUT_DEFAULTS.radius[step])).toEqual([2, 4, 8, 12, 16]);
  });

  it('knows which TUI it read', () => {
    expect(TUI_VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });
});
