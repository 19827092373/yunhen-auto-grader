import {
  gradeRequestSchema,
  type GradeRequest,
  type GradeResponse,
} from "@yunhen/shared-schema";
import { getPhysicsFillBlankRubric } from "../rubrics/physicsFillBlankRepository";
import { recognizeTextFromImage } from "../services/ocrService";
import { scorePhysicsFillBlankWithRubric } from "../services/ruleScoringService";

export async function gradeRoute(input: unknown): Promise<GradeResponse> {
  const request: GradeRequest = gradeRequestSchema.parse(input);
  const traceId = `trace_${Date.now()}`;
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

  const ocrResult = await recognizeTextFromImage(request.imageBase64, {
    debugAnswerText: request.context?.debugAnswerText,
  });
  const result = scorePhysicsFillBlankWithRubric(ocrResult, rubric);

  return {
    score: result.score,
    confidence: result.confidence,
    reason: result.reason,
    normalizedAnswer: result.normalizedAnswer,
    decisionType: result.matched ? "rule" : "fallback",
    traceId,
    needsHumanReview: false,
  };
}
