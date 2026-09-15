import { deriveLadder, isCompleteLadder, RUNGS } from './ladder';
import { LADDERS, NEUTRAL_ROLES, TUI_DEFAULTS } from './defaults';

/**
 * The draft theme is the stored theme's sparse shape, edited immutably.
 * Every write here keeps it sparse: a value reset to default is a key
 * REMOVED, and a branch with nothing left in it is pruned — which is
 * exactly what the PHP side stores, so what the panel shows as "no
 * override" and what the server would print agree.
 */

const isEmptyObject = (value) =>
  value !== null && typeof value === 'object' && Object.keys(value).length === 0;

/**
 * @param {Object}   theme
 * @param {string[]} path
 * @param {*}        value
 * @return {Object} a new theme with the value set
 */
export function setAt(theme, path, value) {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  const child = theme && typeof theme === 'object' ? theme[head] : undefined;
  return {
    ...(theme ?? {}),
    [head]: setAt(child && typeof child === 'object' ? child : {}, rest, value),
  };
}

/**
 * @param {Object}   theme
 * @param {string[]} path
 * @return {Object} a new theme without the key, empty ancestors pruned (never `version`)
 */
export function unsetAt(theme, path) {
  if (!theme || typeof theme !== 'object' || path.length === 0) return theme;
  const [head, ...rest] = path;
  if (!(head in theme)) return theme;

  const next = { ...theme };
  if (rest.length === 0) {
    delete next[head];
  } else {
    const child = unsetAt(theme[head], rest);
    if (isEmptyObject(child)) {
      delete next[head];
    } else {
      next[head] = child;
    }
  }
  return next;
}

/**
 * @param {Object}   theme
 * @param {string[]} path
 * @return {*} the value at the path, or undefined
 */
export function getAt(theme, path) {
  return path.reduce(
    (node, key) => (node === null || node === undefined ? undefined : node[key]),
    theme
  );
}

/**
 * The effective state of one ladder: what the panel shows and what the
 * contrast checks read. An untouched ladder is TUI's default in derived
 * mode; a stored one is whatever was stored, completed from the defaults
 * for any rung a hand-assembled custom ladder left out.
 *
 * @param {Object} theme
 * @param {string} name       primary | secondary | info | success | warning | danger
 * @param {Object} [defaults] TUI_DEFAULTS (injectable for tests)
 * @return {{mode:string, base:string, rungs:Record<string,string>, overridden:boolean}} the ladder as shown
 */
export function effectiveLadder(theme, name, defaults = TUI_DEFAULTS) {
  const stored = getAt(theme, ['colors', name]);
  const fallback = defaults.ladders[name];
  if (!stored) {
    return { mode: 'derived', base: fallback.base, rungs: fallback, overridden: false };
  }
  const rungs = { ...fallback, ...(stored.ladder ?? {}) };
  return {
    mode: stored.mode ?? 'derived',
    base: stored.base ?? rungs.base,
    rungs,
    overridden: true,
  };
}

/**
 * Set a ladder's base colour. Derived mode re-derives every rung; custom
 * mode moves only the base rung, since the others are the author's.
 *
 * @param {Object} theme
 * @param {string} name
 * @param {string} baseHex
 * @return {Object} the updated theme
 */
export function withLadderBase(theme, name, baseHex) {
  const current = effectiveLadder(theme, name);
  if (current.mode === 'custom') {
    return setAt(theme, ['colors', name], {
      mode: 'custom',
      base: baseHex,
      ladder: { ...current.rungs, base: baseHex },
    });
  }
  const ladder = deriveLadder(baseHex);
  if (!ladder) return theme;
  return setAt(theme, ['colors', name], { mode: 'derived', base: baseHex, ladder });
}

/**
 * Switch a ladder between derived and custom. Going custom starts from the
 * rungs currently showing (derived or default), so nothing jumps; going back
 * to derived re-derives from the base, or clears the override entirely when
 * no base was ever chosen.
 *
 * @param {Object}             theme
 * @param {string}             name
 * @param {'derived'|'custom'} mode
 * @return {Object} the updated theme
 */
export function withLadderMode(theme, name, mode) {
  const current = effectiveLadder(theme, name);
  if (mode === current.mode) return theme;

  if (mode === 'custom') {
    // Only a base the author actually chose is recorded: seeding one from
    // the defaults would turn "back to derived" into "derive from the
    // default" instead of "clear the override", and the two differ the
    // next time TUI retunes its palette.
    const storedBase = getAt(theme, ['colors', name, 'base']);
    return setAt(theme, ['colors', name], {
      mode: 'custom',
      ...(storedBase ? { base: storedBase } : {}),
      ladder: { ...current.rungs },
    });
  }

  const storedBase = getAt(theme, ['colors', name, 'base']);
  if (!storedBase) {
    return unsetAt(theme, ['colors', name]);
  }
  const ladder = deriveLadder(storedBase);
  return setAt(theme, ['colors', name], { mode: 'derived', base: storedBase, ladder });
}

/**
 * Edit one rung. Only meaningful in custom mode — a derived ladder is a
 * function of its base — so the ladder is switched to custom first if need be.
 *
 * @param {Object} theme
 * @param {string} name
 * @param {string} rung
 * @param {string} hex
 * @return {Object} the updated theme
 */
export function withLadderRung(theme, name, rung, hex) {
  if (!RUNGS.includes(rung)) return theme;
  const custom = withLadderMode(theme, name, 'custom');
  const current = effectiveLadder(custom, name);
  return setAt(custom, ['colors', name], {
    mode: 'custom',
    base: rung === 'base' ? hex : current.base,
    ladder: { ...current.rungs, [rung]: hex },
  });
}

/**
 * @param {Object} theme
 * @param {string} name
 * @return {Object} the theme with the ladder back on TUI's default
 */
export function withoutLadder(theme, name) {
  return unsetAt(theme, ['colors', name]);
}

/**
 * @param {Object}      theme
 * @param {string}      role  a NEUTRAL_ROLES key
 * @param {string|null} hex   null resets to default
 * @return {Object} the updated theme
 */
export function withNeutral(theme, role, hex) {
  if (!NEUTRAL_ROLES.includes(role)) return theme;
  return hex === null
    ? unsetAt(theme, ['colors', 'neutral', role])
    : setAt(theme, ['colors', 'neutral', role], hex);
}

/**
 * @param {Object}      theme
 * @param {string|null} hex   null resets to default
 * @return {Object} the updated theme
 */
export function withFocusRing(theme, hex) {
  return hex === null ? unsetAt(theme, ['colors', 'focus_ring']) : setAt(theme, ['colors', 'focus_ring'], hex);
}

/**
 * The effective colour map the contrast checks read: defaults with the
 * draft's overrides applied.
 *
 * @param {Object} theme
 * @param {Object} [defaults]
 * @return {{ladders:Object, neutral:Object, focus_ring:string}} the effective map
 */
export function effectiveColors(theme, defaults = TUI_DEFAULTS) {
  return {
    ladders: Object.fromEntries(
      LADDERS.map((name) => [name, effectiveLadder(theme, name, defaults).rungs])
    ),
    neutral: { ...defaults.neutral, ...(getAt(theme, ['colors', 'neutral']) ?? {}) },
    focus_ring: getAt(theme, ['colors', 'focus_ring']) ?? defaults.focus_ring,
  };
}

/**
 * Whether a stored ladder is well-formed enough to display without help.
 * Exposed for the panel's "this was stored by something else" guard.
 *
 * @param {Object} theme
 * @param {string} name
 * @return {boolean} whether the stored ladder has every rung
 */
export function hasCompleteStoredLadder(theme, name) {
  return isCompleteLadder(getAt(theme, ['colors', name, 'ladder']));
}
