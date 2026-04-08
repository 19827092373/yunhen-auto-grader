import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@yunhen/platform-adapters": new URL("./packages/platform-adapters/src/index.ts", import.meta.url)
        .pathname,
      "@yunhen/scoring-rules": new URL("./packages/scoring-rules/src/index.ts", import.meta.url).pathname,
      "@yunhen/shared-schema": new URL("./packages/shared-schema/src/index.ts", import.meta.url).pathname,
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
