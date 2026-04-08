import { describe, expect, it } from "vitest";
import { normalizePhysicsAnswer } from "@yunhen/scoring-rules";

describe("normalizePhysicsAnswer", () => {
  it("trims whitespace", () => {
    expect(normalizePhysicsAnswer("  电流变大  ")).toBe("电流变大");
  });

  it("collapses inner whitespace", () => {
    expect(normalizePhysicsAnswer("电流   变大")).toBe("电流变大");
  });

  it("keeps unit strings for later matching", () => {
    expect(normalizePhysicsAnswer("  2   V ")).toBe("2V");
  });
});
