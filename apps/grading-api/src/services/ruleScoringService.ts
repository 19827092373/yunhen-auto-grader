import { scorePhysicsFillBlank } from "@yunhen/scoring-rules";
import type { OcrResult } from "./ocrService";
import type { PhysicsFillBlankRubric } from "../rubrics/physicsFillBlankRepository";

export interface RuleScoringResult {
  score: number;
  confidence: number;
  reason: string;
  normalizedAnswer: string;
  matched: boolean;
}

function uniqueCandidates(candidates: string[]): string[] {
  return [...new Set(candidates.map((candidate) => candidate.trim()).filter(Boolean))];
}

export function scorePhysicsFillBlankWithRubric(
  ocrResult: OcrResult,
  rubric: PhysicsFillBlankRubric,
): RuleScoringResult {
  const answerCandidates = uniqueCandidates([
    ...ocrResult.segments,
    ocrResult.rawText,
  ]);

  const result = scorePhysicsFillBlank({
    answerCandidates,
    standardAnswer: rubric.standardAnswer,
    acceptedAnswers: rubric.acceptedAnswers,
    maxScore: rubric.maxScore,
  });

  return {
    score: result.score,
    confidence: result.confidence,
    reason: result.reason,
    normalizedAnswer: result.normalizedAnswer,
    matched: result.matched,
  };
}
