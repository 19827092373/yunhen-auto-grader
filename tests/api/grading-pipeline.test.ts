import { describe, expect, it } from "vitest";
import { runGradingPipeline } from "../../apps/grading-api/src/services/gradingPipelineService";
import type { LlmProvider } from "../../apps/grading-api/src/services/llm/types";
import type { PhysicsFillBlankRubric } from "../../apps/grading-api/src/rubrics/physicsFillBlankRepository";

const TEST_RUBRIC: PhysicsFillBlankRubric = {
  questionId: "Q1",
  rubricId: "test_v1",
  prompt: "电路中电流的大小？",
  standardAnswer: "2A",
  acceptedAnswers: ["两安", "2安"],
  maxScore: 2,
};

function makeMockLlm(overrides: Partial<LlmProvider> = {}): LlmProvider {
  return {
    recognizeFromImage: async () => ({ recognizedText: "", confidence: 0.1 }),
    judgeSemanticEquivalence: async () => ({
      equivalent: false,
      partialCredit: false,
      confidence: 0.9,
      reason: "不等价",
    }),
    ...overrides,
  };
}

describe("runGradingPipeline", () => {
  it("returns rule result when rule matches and LLM agrees", async () => {
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: true,
        partialCredit: false,
        confidence: 0.95,
        reason: "等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "2A",
      },
      llm,
    );

    expect(result.score).toBe(2);
    expect(result.decisionType).toBe("rule");
    expect(result.needsHumanReview).toBe(false);
  });

  it("returns llm result when rule misses but LLM says equivalent", async () => {
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: true,
        partialCredit: false,
        confidence: 0.88,
        reason: "语义等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "两安培",  // not in acceptedAnswers, rule will miss
      },
      llm,
    );

    expect(result.score).toBe(2);
    expect(result.decisionType).toBe("llm");
    expect(result.needsHumanReview).toBe(false);
  });

  it("returns zero score when both rule and LLM agree answer is wrong", async () => {
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: false,
        partialCredit: false,
        confidence: 0.9,
        reason: "不等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "5A",
      },
      llm,
    );

    expect(result.score).toBe(0);
    expect(result.needsHumanReview).toBe(false);
  });

  it("returns needsHumanReview when rule and LLM conflict after retry", async () => {
    // Rule will match (debugAnswerText = "2A"), LLM always says not equivalent → conflict
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: false,
        partialCredit: false,
        confidence: 0.9,
        reason: "LLM says no",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "2A",
      },
      llm,
    );

    expect(result.needsHumanReview).toBe(true);
    expect(result.score).toBe(0);
    expect(result.decisionType).toBe("fallback");
  });

  it("uses LLM visual text when OCR is empty", async () => {
    const llm = makeMockLlm({
      recognizeFromImage: async () => ({ recognizedText: "2A", confidence: 0.85 }),
      judgeSemanticEquivalence: async () => ({
        equivalent: true,
        partialCredit: false,
        confidence: 0.9,
        reason: "等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",  // not SVG, OCR returns empty → triggers LLM visual
        rubric: TEST_RUBRIC,
        subject: "physics",
        // no debugAnswerText
      },
      llm,
    );

    // LLM visual returned "2A" → rule matches → LLM confirms → score = 2
    expect(result.score).toBe(2);
    expect(result.needsHumanReview).toBe(false);
  });
});
