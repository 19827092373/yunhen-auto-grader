import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@yunhen/scoring-rules": new URL("./src/index.ts", import.meta.url).pathname,
      "@yunhen/shared-schema": new URL("../shared-schema/src/index.ts", import.meta.url).pathname,
    },
  },
  test: {
    include: ["../../tests/rules/**/*.test.ts"],
  },
});
