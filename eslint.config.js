import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', '.wrangler/'] },
  js.configs.recommended,
  {
    files: ['i18n.js', 'api-config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: globals.browser }
  },
  {
    files: ['app.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'script',
      // Localized content defined by i18n.js, which is loaded just before app.js.
      globals: {
        ...globals.browser,
        copy: 'readonly',
        sampleMessages: 'readonly',
        quizData: 'readonly'
      }
    }
  },
  {
    files: ['service-worker.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: globals.serviceworker }
  },
  {
    files: ['worker.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: globals.worker }
  },
  {
    files: ['server.mjs', 'test/**/*.mjs', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: globals.node }
  },
  {
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
      curly: ['error', 'multi-line']
    }
  }
];
