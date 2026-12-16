import fs from 'node:fs';
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-plugin-prettier/recommended';
import tseslint from 'typescript-eslint';
import vitest from '@vitest/eslint-plugin';

const prettierOptions = fs.existsSync('.prettierrc')
  ? JSON.parse(fs.readFileSync('.prettierrc', 'utf8'))
  : {};

export default defineConfig([
  globalIgnores([
    'build/**',
    'coverage/**',
    '.v5-migration-backup/**',
    'internals/**',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  prettier,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, ...globals.vitest },
    },
    rules: {
      'prettier/prettier': ['warn', prettierOptions],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // TypeScript reports undefined names itself
      'no-undef': 'off',
      // The old `react-app` preset was lenient about these. They start as
      // warnings so that the upgrade does not block you; tighten them later.
      '@typescript-eslint/no-unused-vars': ['warn', { args: 'none' }],
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-wrapper-object-types': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      '@typescript-eslint/no-require-imports': 'warn',
      '@typescript-eslint/ban-ts-comment': 'warn',
      'no-empty-pattern': 'warn',
      'no-empty': 'warn',
      'prefer-const': 'warn',
      'no-var': 'warn',
      '@typescript-eslint/no-duplicate-enum-values': 'warn',
      'require-yield': 'off',
    },
  },
  {
    // A forgotten `.only` silently skips every other test in the file
    files: ['**/*.test.{js,jsx,ts,tsx}', '**/__tests__/**/*.{js,jsx,ts,tsx}'],
    plugins: { vitest },
    rules: { 'vitest/no-focused-tests': 'error' },
  },
]);
