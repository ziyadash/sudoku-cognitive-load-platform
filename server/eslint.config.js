const js = require("@eslint/js");
const globals = require("globals");
const tseslint = require("typescript-eslint");

const sharedRules = {
  "eqeqeq": ["error", "always"],
  "curly": ["error", "all"],
  "prefer-const": "warn",
  "no-var": "error",
  "object-shorthand": "warn",
};

module.exports = tseslint.config(
  js.configs.recommended,
  {
    // TypeScript rules scoped to .ts files only — avoids linting .js config files
    // with TypeScript-specific rules like no-require-imports.
    files: ["**/*.ts"],
    extends: tseslint.configs.recommended,
    languageOptions: {
      ecmaVersion: "latest",
      globals: { ...globals.node },
    },
    rules: {
      ...sharedRules,
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
    rules: {
      ...sharedRules,
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // Relax TypeScript strictness in test files — any types and require() calls
    // are common in Jest mock patterns and don't warrant errors in tests.
    files: ["tests/**/*.test.ts", "tests/**/*.test.js"],
    languageOptions: {
      globals: { ...globals.jest },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {
    ignores: ["node_modules/**", "coverage/**", "dist/**"],
  }
);
