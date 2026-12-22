/**
 * ESLint configuration for the Tangible Appearance panel.
 *
 * Kept aligned with the consuming plugin configurations: WordPress provides
 * the code-quality rules, while repository-level Prettier owns formatting.
 */
module.exports = {
  root: true,
  extends: ['plugin:@wordpress/eslint-plugin/recommended-with-formatting', 'prettier'],
  globals: {
    React: 'readonly',
  },
  settings: {
    react: {
      version: '18.3',
    },
  },
  parserOptions: {
    requireConfigFile: false,
    babelOptions: {
      presets: [require.resolve('@wordpress/babel-preset-default')],
    },
  },
  rules: {
    // The panel's strings load under the PHP package's text domain
    // (wp_set_script_translations in AppearancePage), whichever plugin's
    // build serves it.
    '@wordpress/i18n-text-domain': ['error', { allowedTextDomain: 'tangible-wp-appearance' }],
  },
  overrides: [
    {
      files: ['**/@(test|__tests__)/**/*.js', '**/?(*.)test.js', '**/__mocks__/**/*.js'],
      extends: ['plugin:@wordpress/eslint-plugin/test-unit'],
    },
  ],
};
