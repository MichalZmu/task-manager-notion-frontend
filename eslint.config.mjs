import js from '@eslint/js';
import ts from 'typescript-eslint';
import angular from 'angular-eslint';

export default ts.config(
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**', '.angular/**', 'prototypes/**', 'pen-pot/**'] },
  {
    files: ['src/**/*.ts'],
    extends: [js.configs.recommended, ...ts.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      // Legacy API payloads are gradually typed; keep lint useful without a mass rewrite.
      '@typescript-eslint/no-explicit-any': 'off',
      '@angular-eslint/prefer-inject': 'off',
      '@angular-eslint/no-output-native': 'off',
      '@angular-eslint/no-output-on-prefix': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  { files: ['**/*.spec.ts'], rules: { '@angular-eslint/no-inputs-metadata-property': 'off' } },
  {
    files: ['src/**/*.html'],
    extends: [...angular.configs.templateRecommended],
  },
);
