import { describe, expect, it } from "vitest";
import {
  extractMaxScore,
  extractQuestionId,
  extractScoreValue,
} from "../../packages/platform-adapters/src/yunhen/parsers";

describe("yunhen parsers", () => {
  it("extracts question id from metadata text", () => {
    expect(extractQuestionId("题号: Q12")).toBe("Q12");
  });

  it("extracts score value from score button text", () => {
    expect(extractScoreValue("2分")).toBe(2);
  });

  it("extracts max score from candidate texts", () => {
    expect(extractMaxScore(["1分", "满分: 3", "2分"])).toBe(3);
  });
});
