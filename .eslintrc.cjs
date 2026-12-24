module.exports = {
  root: true,
  env: { browser: true, es2020: true, node: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs', 'node_modules'],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint'],
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
  },
  overrides: [{
    // Comparison works on parsed documents. How they are drawn must not change its result.
    files: ['src/diff/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['layout', 'components'].flatMap(name =>
      ['..', '../..'].flatMap(root => [`${root}/${name}`, `${root}/${name}/*`])) }] },
  }],
};
