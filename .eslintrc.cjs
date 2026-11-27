module.exports = {
  env: {
    es2021: true,
    node: true,
    jest: true,
  },
  extends: ['airbnb-base'],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  settings: {
    'import/resolver': {
      node: {
        extensions: ['.js', '.jsx', '.ts', '.tsx'],
      },
    },
  },
  plugins: ['@typescript-eslint'],
  rules: {
    'brace-style': [2, 'stroustrup'],
    'import/extensions': [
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
    // TypeScript already checks that imports resolve (`yarn typecheck`), also for packages with
    // an `exports` map only, which this rule's Node resolver does not support (e.g. tsdown)
    'import/no-unresolved': 'off',
    // airbnb's globs (e.g. `tests/**`) are resolved against the working directory, so they fail
    // when ESLint runs from another folder (e.g. in an editor): match on any path instead
    'import/no-extraneous-dependencies': ['error', {
      devDependencies: [
        '**/tests/**',
        '**/*.config.{js,cjs,mjs,ts}',
        '**/.eslintrc.{js,cjs}',
      ],
      optionalDependencies: false,
      packageDir: __dirname,
    }],
  },
};
