import { randomUUID } from "node:crypto";
import { gradeRequestSchema, type GradeResponse } from "@yunhen/shared-schema";
import { getPhysicsFillBlankRubric } from "../rubrics/physicsFillBlankRepository";
import { runGradingPipeline } from "../services/gradingPipelineService";
import type { LlmProvider } from "../services/llm/index";

export async function gradeRoute(input: unknown, llmProvider: LlmProvider): Promise<GradeResponse> {
  const request = gradeRequestSchema.parse(input);
  const traceId = randomUUID();

  const rubric = getPhysicsFillBlankRubric({
    questionId: request.questionId,
    rubricId: request.rubricId,
  });

  if (!rubric) {
    return {
      score: 0,
      confidence: 0.2,
      reason: "No rubric configuration found for this question.",
      normalizedAnswer: "",
      decisionType: "fallback",
      traceId,
      needsHumanReview: false,
    };
  }

  try {
    const result = await runGradingPipeline(
      {
        imageBase64: request.imageBase64,
        rubric,
        subject: request.subject,
        debugAnswerText: request.context?.debugAnswerText,
      },
      llmProvider,
    );
    return { ...result, traceId };
  } catch {
    return {
      score: 0,
      confidence: 0,
      reason: "LLM/OCR provider error — grading deferred to human review.",
      normalizedAnswer: "",
      decisionType: "fallback",
      traceId,
      needsHumanReview: true,
    };
  }
}
