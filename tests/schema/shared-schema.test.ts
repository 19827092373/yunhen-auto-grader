import { describe, expect, it } from "vitest";
import { gradeRequestSchema, gradeResponseSchema } from "@yunhen/shared-schema";

describe("shared-schema", () => {
  it("accepts valid grade request", () => {
    const parsed = gradeRequestSchema.parse({
      platform: "yunhen",
      subject: "physics",
      questionType: "fill_blank",
      questionId: "Q1",
      maxScore: 2,
      imageBase64: "data:image/png;base64,abc",
      rubricId: "physics_fill_blank_v1",
      context: {
        debugAnswerText: "电流变大",
      },
    });

    expect(parsed.questionId).toBe("Q1");
    expect(parsed.context?.debugAnswerText).toBe("电流变大");
  });

  it("accepts any non-empty platform and subject (cross-subject extensible)", () => {
    const parsed = gradeRequestSchema.parse({
      platform: "chemistry_platform",
      subject: "chemistry",
      questionType: "fill_blank",
      questionId: "Q1",
      maxScore: 2,
      imageBase64: "data:image/png;base64,abc",
      rubricId: "chemistry_fill_blank_v1",
    });
    expect(parsed.platform).toBe("chemistry_platform");
    expect(parsed.subject).toBe("chemistry");
  });

  it("rejects empty platform string", () => {
    expect(() =>
      gradeRequestSchema.parse({
        platform: "",
        subject: "physics",
        questionType: "fill_blank",
        questionId: "Q1",
        maxScore: 2,
        imageBase64: "data:image/png;base64,abc",
        rubricId: "physics_fill_blank_v1",
      }),
    ).toThrow();
  });

  it("accepts valid grade response", () => {
    const parsed = gradeResponseSchema.parse({
      score: 2,
      confidence: 0.95,
      reason: "ok",
      normalizedAnswer: "电流变大",
      decisionType: "rule",
      traceId: "trace_1",
    });

    expect(parsed.decisionType).toBe("rule");
  });
});
