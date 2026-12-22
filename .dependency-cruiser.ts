// Rules of module dependencies for dependency-cruiser: the shared rules and no cycles through types.
import type { IConfiguration } from "dependency-cruiser";

import { standardLayerRules } from "./standards/layout.ts";

const config: IConfiguration = {
  forbidden: [
    ...standardLayerRules,
    {
      name: "no-type-cycles",
      severity: "error",
      comment: "Stricter than the standard: modules form no cycles, not even through types.",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    doNotFollow: { path: "node_modules" },
  },
};

export default config;
