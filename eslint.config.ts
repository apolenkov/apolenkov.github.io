// ESLint for the repository: TypeScript checked by type, strict rules, security and Latin identifiers.
import js from "@eslint/js";
import type { Linter } from "eslint";
import { defineConfig } from "eslint/config";
import functional from "eslint-plugin-functional";
import security from "eslint-plugin-security";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import sonarjs from "eslint-plugin-sonarjs";
import globals from "globals";
import tseslint from "typescript-eslint";

const MAX_COMPLEXITY = 5;
const MAX_LINES_PER_FUNCTION = 30;
const MAX_DEPTH = 2;
const MAX_PARAMS = 3;
const IGNORED_MAGIC_NUMBERS = [-1, 0, 1, 2];
const DUPLICATE_STRING_THRESHOLD = 3;
const LATIN_IDENTIFIER = "^[A-Za-z_$][A-Za-z0-9_$]*$";
const namedExport = { selector: "ExportDefaultDeclaration", message: "Use a named export." };
const namedColor = {
  selector:
    ":matches(FunctionDeclaration, ArrowFunctionExpression) Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
  message: "Use a named constant for colors.",
};

// Comments are in English: Cyrillic is an error unless the comment carries an allow-cyrillic reason.
const ENGLISH_COMMENTS: Linter.RuleEntry = [
  "error",
  {
    regularExpression: "^(?!.*allow-cyrillic: \\S)[\\s\\S]*[\\u0400-\\u04FF]",
    message: "Comments must be in English; Cyrillic is allowed only with an allow-cyrillic reason.",
  },
];

export default defineConfig([
  {
    files: ["**/*.ts"],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    plugins: {
      functional,
      security,
      sonarjs,
      "simple-import-sort": simpleImportSort,
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
    rules: {
      // TypeScript already checks no-undef.
      "no-undef": "off",
      // TypeScript already checks no-unused-vars.
      "no-unused-vars": "off",
      // TypeScript already checks no-redeclare.
      "no-redeclare": "off",
      eqeqeq: "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "sonarjs/assertions-in-tests": "error",
      "sonarjs/no-ignored-return": "error",
      "sonarjs/anchor-precedence": "error",
      "sonarjs/duplicates-in-character-class": "error",
      "sonarjs/stateful-regex": "error",
      "sonarjs/no-inverted-boolean-check": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-nocheck": true, "ts-expect-error": true, "ts-check": false },
      ],
      "no-warning-comments": ["error", { terms: ["prettier-ignore"], location: "anywhere" }],
      "sonarjs/comment-regex": ENGLISH_COMMENTS,
      "@typescript-eslint/no-floating-promises": [
        "error",
        {
          allowForKnownSafeCalls: [
            { from: "package", package: "node:test", name: ["test", "describe"] },
          ],
        },
      ],
      "functional/no-let": ["error", { allowInFunctions: true }],
      "functional/no-classes": "error",
      "functional/no-this-expressions": "error",
      "no-param-reassign": ["error", { props: true }],
      "no-continue": "error",
      "no-labels": "error",
      "sonarjs/cognitive-complexity": ["error", MAX_COMPLEXITY],
      "max-lines-per-function": ["error", { max: MAX_LINES_PER_FUNCTION }],
      "max-depth": ["error", MAX_DEPTH],
      "max-params": ["error", MAX_PARAMS],
      "no-nested-ternary": "error",
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "function", format: ["camelCase"] },
        {
          selector: "typeLike",
          format: ["PascalCase"],
          custom: { regex: LATIN_IDENTIFIER, match: true },
        },
      ],
      "id-match": ["error", LATIN_IDENTIFIER, { onlyDeclarations: true, properties: false }],
      "security/detect-bidi-characters": "error",
      "security/detect-child-process": "error",
      "security/detect-eval-with-expression": "error",
      "security/detect-pseudoRandomBytes": "error",
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
      "no-restricted-syntax": ["error", namedExport, namedColor],
      "@typescript-eslint/no-magic-numbers": [
        "error",
        { ignore: IGNORED_MAGIC_NUMBERS, ignoreArrayIndexes: true },
      ],
      "sonarjs/no-duplicate-string": ["error", { threshold: DUPLICATE_STRING_THRESHOLD }],
    },
  },
  {
    files: ["**/*.js"],
    extends: [js.configs.recommended],
    plugins: { sonarjs },
    languageOptions: { sourceType: "module", globals: globals.browser },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    rules: { "sonarjs/comment-regex": ENGLISH_COMMENTS },
  },
  {
    files: ["**/*.test.ts"],
    rules: {
      "sonarjs/no-exclusive-tests": "error",
      "sonarjs/no-skipped-tests": "error",
      "sonarjs/no-duplicate-test-title": "error",
      "sonarjs/no-empty-test-title": "error",
      "sonarjs/no-trivial-assertions": "error",
      "sonarjs/inverted-assertion-arguments": "error",
      "sonarjs/no-incomplete-assertions": "error",
      "sonarjs/assertions-in-test-cases": "error",
      "sonarjs/async-test-assertions": "error",
      "sonarjs/no-incompatible-assertion-types": "error",
      "sonarjs/hooks-before-test-cases": "error",
    },
  },
  {
    files: ["eslint.config.ts", "knip.ts", ".dependency-cruiser.ts", "prettier.config.ts"],
    // Config loaders require a default export; color literals still need names.
    rules: { "no-restricted-syntax": ["error", namedColor] },
  },
]);
