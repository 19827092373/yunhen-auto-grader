import { describe, expect, it } from "vitest";
import { scorePhysicsFillBlank } from "@yunhen/scoring-rules";

describe("scorePhysicsFillBlank", () => {
  it("returns full score for accepted answers", () => {
    const result = scorePhysicsFillBlank({
      answerCandidates: ["电流增大"],
      standardAnswer: "电流变大",
      acceptedAnswers: ["电流增大"],
      maxScore: 2,
    });

    expect(result.score).toBe(2);
    expect(result.matched).toBe(true);
  });

  it("returns zero score for non-matching answers", () => {
    const result = scorePhysicsFillBlank({
      answerCandidates: ["电流不变"],
      standardAnswer: "电流变大",
      acceptedAnswers: ["电流增大"],
      maxScore: 2,
    });

    expect(result.score).toBe(0);
    expect(result.matched).toBe(false);
  });
});
