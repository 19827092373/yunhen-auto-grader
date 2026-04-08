import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@yunhen/shared-schema": new URL("./src/index.ts", import.meta.url).pathname,
    },
  },
  test: {
    include: ["../../tests/schema/**/*.test.ts"],
  },
});
