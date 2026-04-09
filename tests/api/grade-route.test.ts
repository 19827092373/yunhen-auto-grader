import { describe, expect, it } from "vitest";
import { buildServer } from "../../apps/grading-api/src/app";
import { getMockQuestions } from "../../apps/grading-api/src/rubrics/mockQuestions";
import type { LlmProvider } from "../../apps/grading-api/src/services/llm/types";

/** Mock that confirms whatever the student wrote is equivalent (simulates confident LLM agreement) */
function makeAgreeingLlm(): LlmProvider {
  return {
    recognizeFromImage: async () => ({ recognizedText: "", confidence: 0.1 }),
    judgeSemanticEquivalence: async () => ({
      equivalent: true,
      partialCredit: false,
      confidence: 0.95,
      reason: "等价",
    }),
  };
}

/** Mock that always says not equivalent (simulates LLM disagreeing) */
function makeDisagreeingLlm(): LlmProvider {
  return {
    recognizeFromImage: async () => ({ recognizedText: "", confidence: 0.1 }),
    judgeSemanticEquivalence: async () => ({
      equivalent: false,
      partialCredit: false,
      confidence: 0.9,
      reason: "不等价",
    }),
  };
}

describe("grading-api", () => {
  it("returns a rule-scored full score for a configured mock question", async () => {
    const app = buildServer({ llmProvider: makeAgreeingLlm() });
    const question = getMockQuestions()[0];

    const response = await app.inject({
      method: "POST",
      url: "/grade",
      payload: {
        platform: "yunhen",
        subject: "physics",
        questionType: "fill_blank",
        questionId: question.id,
        maxScore: 2,
        imageBase64: question.image,
        rubricId: question.rubricId,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      score: 2,
      decisionType: "rule",
      normalizedAnswer: "电流变大".normalize("NFKC").toUpperCase().replace(/\s+/g, ""),
    });

    await app.close();
  });

  it("returns llm-scored result when rule misses but LLM says equivalent", async () => {
    const app = buildServer({ llmProvider: makeAgreeingLlm() });

    const response = await app.inject({
      method: "POST",
      url: "/grade",
      payload: {
        platform: "yunhen",
        subject: "physics",
        questionType: "fill_blank",
        questionId: "Q1",
        maxScore: 2,
        imageBase64: "data:image/png;base64,abc",
        rubricId: "physics_fill_blank_v1",
        context: {
          debugAnswerText: "电流不变",
        },
      },
    });

    expect(response.statusCode).toBe(200);
    // Rule misses (wrong answer) but LLM says equivalent → "llm" decision
    expect(response.json()).toMatchObject({
      score: 2,
      decisionType: "llm",
    });

    await app.close();
  });

  it("returns needsHumanReview when provider throws", async () => {
    const failingLlm: LlmProvider = {
      recognizeFromImage: async () => { throw new Error("provider unavailable"); },
      judgeSemanticEquivalence: async () => { throw new Error("provider unavailable"); },
    };
    const app = buildServer({ llmProvider: failingLlm });

    const response = await app.inject({
      method: "POST",
      url: "/grade",
      payload: {
        platform: "yunhen",
        subject: "physics",
        questionType: "fill_blank",
        questionId: "Q1",
        maxScore: 2,
        imageBase64: "data:image/png;base64,abc",
        rubricId: "physics_fill_blank_v1",
        context: { debugAnswerText: "2A" },
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      score: 0,
      decisionType: "fallback",
      needsHumanReview: true,
    });

    await app.close();
  });

  it("returns conflict result when rule matches but LLM always disagrees", async () => {
    const app = buildServer({ llmProvider: makeDisagreeingLlm() });
    const question = getMockQuestions()[0];

    const response = await app.inject({
      method: "POST",
      url: "/grade",
      payload: {
        platform: "yunhen",
        subject: "physics",
        questionType: "fill_blank",
        questionId: question.id,
        maxScore: 2,
        imageBase64: question.image,
        rubricId: question.rubricId,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      score: 0,
      decisionType: "fallback",
      needsHumanReview: true,
    });

    await app.close();
  });
});
