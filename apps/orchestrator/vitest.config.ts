import { defineConfig, mergeConfig } from "vitest/config";

import { reactTestConfig } from "@hub/config/vitest";

export default defineConfig({
  test: {
    projects: [
      // The hub's React code, in a browser-like DOM.
      mergeConfig(reactTestConfig, { test: { name: "app" } }),
      // The Worker: no DOM. Node has the same Request, Response and Headers.
      {
        test: {
          name: "worker",
          include: ["worker/**/*.test.ts"],
          environment: "node",
        },
      },
    ],
  },
});
