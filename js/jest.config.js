const path = require('path');
const defaultConfig = require('@wordpress/scripts/config/jest-unit.config');

// The package's own suite covers its pure modules (colour maths, ladder
// derivation, contrast, the sparse draft, TUI defaults). Components are
// exercised in the consuming plugins' suites, which carry the @wordpress/*
// and @tangible/ui mocks.
//
// The pure modules import TUI's colour utilities for real, not mocked:
// the ladder derivation is only as right as TUI's OKLCH conversions.
// Two accommodations for that under jest's CommonJS resolver:
// - TUI's `exports` map declares those subpaths with an `import` condition
//   only, which jest does not follow, so they are mapped to their files.
// - TUI ships ESM, so it must not be excluded from the babel transform.
// Resolved through an exported file: TUI's exports map hides package.json.
const tui = path.dirname(
  require.resolve('@tangible/ui/figma-tokens.json', { paths: [__dirname] })
);

module.exports = {
  ...defaultConfig,
  rootDir: __dirname,
  testMatch: ['<rootDir>/src/**/__tests__/**/*.test.js'],
  moduleNameMapper: {
    ...(defaultConfig.moduleNameMapper || {}),
    '^@tangible/ui/utils/color$': path.join(tui, 'utils/color/color.js'),
    '^@tangible/ui/utils/color/contrast$': path.join(tui, 'utils/color/contrast.js'),
  },
  transformIgnorePatterns: ['/node_modules/(?!.*@tangible[/+]ui)'],
};
