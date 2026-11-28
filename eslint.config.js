import { defineConfig, globalIgnores } from 'eslint/config';
import { createNodeResolver } from 'eslint-plugin-import-x';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import airbnbBase from './eslint/airbnb-base.js';

export default defineConfig([
  globalIgnores(['dist/', 'docs/api/', 'docs/.vitepress/cache/', 'docs/.vitepress/dist/']),
  {
    files: ['**/*.{ts,js,cjs,mjs}'],
    extends: [airbnbBase],
    plugins: {
      '@typescript-eslint': tseslint.plugin,
    },
    languageOptions: {
      parser: tseslint.parser,
      ecmaVersion: 'latest',
      globals: {
        ...globals.es2021,
        ...globals.node,
      },
    },
    settings: {
      'import-x/resolver-next': [
        createNodeResolver({ extensions: ['.js', '.jsx', '.ts', '.tsx'] }),
      ],
    },
    rules: {
      '@stylistic/brace-style': ['error', 'stroustrup'],
      'import-x/extensions': [
        'error',
        'always',
        {
          js: 'never',
          jsx: 'never',
          ts: 'never',
          tsx: 'never',
        },
      ],
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn'],
      'no-underscore-dangle': 'off',
      'no-shadow': 'off',
      '@typescript-eslint/no-shadow': ['error'],
      'no-plusplus': 'off',
      'require-await': 'warn',
      curly: ['warn', 'all'],
      'func-names': 'off',
      // TypeScript already checks that imports resolve (`yarn typecheck`)
      'import-x/no-unresolved': 'off',
      // Match the devDependencies globs on any path, independently of the working directory
      'import-x/no-extraneous-dependencies': ['error', {
        devDependencies: [
          '**/tests/**',
          '**/docs/**',
          '**/docs/.vitepress/**',
          '**/*.config.{js,cjs,mjs,ts}',
          '**/eslint/**',
        ],
        optionalDependencies: false,
        packageDir: import.meta.dirname,
      }],
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      // Reports TypeScript overloads as redeclarations: TypeScript itself reports real ones
      'no-redeclare': 'off',
    },
  },
  {
    // ES modules run by Node.js as they are (e.g. this file): relative imports need the extension
    files: ['**/*.{js,mjs}'],
    rules: {
      'import-x/extensions': ['error', 'ignorePackages'],
    },
  },
  {
    files: ['tests/**'],
    languageOptions: {
      globals: globals.jest,
    },
  },
  {
    // Examples of the documentation: shown in parts, type-checked, never executed
    files: ['docs/snippets/**'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
      'no-console': 'off',
      // They import the package by its name, mapped to the sources by tsconfig.json: TypeScript
      // checks those imports, while these rules would read the built JavaScript
      'import-x/no-extraneous-dependencies': 'off',
      'import-x/named': 'off',
      'import-x/prefer-default-export': 'off',
    },
  },
]);
