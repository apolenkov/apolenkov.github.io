// ESLint for the repository: the shared standard from standards/eslint.ts plus the browser entry point.
import js from "@eslint/js";
import type { Linter } from "eslint";
import { defineConfig } from "eslint/config";
import sonarjs from "eslint-plugin-sonarjs";
import globals from "globals";

import { standardEslintConfig } from "./standards/eslint.ts";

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
    files: ["**/*.{ts,js,mjs}"],
    ignores: ["**/*.test.{ts,js,mjs}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["**/*.test.ts", "**/*.test.js", "**/*.test.mjs"] }] },
      ],
    },
  },
  // The hash-pinned copies in standards/ follow only the shared rules they were released with.
  ...standardEslintConfig({ rootDir: import.meta.dirname }),
  {
    files: ["**/*.js"],
    extends: [js.configs.recommended],
    plugins: { sonarjs },
    languageOptions: { sourceType: "module", globals: globals.browser },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    rules: { "sonarjs/comment-regex": ENGLISH_COMMENTS },
  },
]);
