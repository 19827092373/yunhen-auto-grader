import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  "./packages/shared-schema/vitest.config.ts",
  "./packages/scoring-rules/vitest.config.ts",
  "./apps/grading-api/vitest.config.ts",
]);
