// ESLint for the repository: the shared standard, the folder layout and the browser entry point.
import { defineConfig } from "eslint/config";
import globals from "globals";

import { standardEslintConfig } from "./standards/eslint.ts";
import { layoutConfig } from "./standards/layout.ts";

export default defineConfig([
  ...layoutConfig({ rootDir: import.meta.dirname }),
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
  ...standardEslintConfig({ rootDir: import.meta.dirname, browserGlobals: globals.browser }),
]);
