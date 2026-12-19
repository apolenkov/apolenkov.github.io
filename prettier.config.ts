// Configures Prettier: thresholds come from the shared standard, indentation and line endings from .editorconfig.
import type { Config } from "prettier";

import shared from "./standards/prettier.json" with { type: "json" };

const config: Config = { ...shared };

export default config;
