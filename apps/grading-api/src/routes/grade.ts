import {
  gradeRequestSchema,
  type GradeRequest,
  type GradeResponse,
} from "@yunhen/shared-schema";
import { normalizePhysicsAnswer } from "@yunhen/scoring-rules";

export async function gradeRoute(input: unknown): Promise<GradeResponse> {
  const request: GradeRequest = gradeRequestSchema.parse(input);
  const normalizedAnswer = normalizePhysicsAnswer("");

  return {
    score: request.maxScore,
    confidence: 0.99,
    reason: "Preparation mode mock result",
    normalizedAnswer,
    decisionType: "fallback",
    traceId: `trace_${Date.now()}`,
  };
}
