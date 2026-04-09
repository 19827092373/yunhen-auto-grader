import { CONFIDENCE_THRESHOLDS, type DecisionType } from "@yunhen/shared-schema";
import type { PhysicsFillBlankRubric } from "../rubrics/physicsFillBlankRepository";
import { recognizeTextFromImage, type OcrResult } from "./ocrService";
import { scorePhysicsFillBlankWithRubric, type RuleScoringResult } from "./ruleScoringService";
import type { LlmProvider, LlmSemanticResult } from "./llm/index";

export interface PipelineInput {
  imageBase64: string;
  rubric: PhysicsFillBlankRubric;
  subject: string;
  debugAnswerText?: string;
}

export interface PipelineResult {
  score: number;
  confidence: number;
  reason: string;
  normalizedAnswer: string;
  decisionType: DecisionType;
  needsHumanReview: boolean;
}

function isConflict(rule: RuleScoringResult, llm: LlmSemanticResult): boolean {
  // Conflict only when rule says correct but LLM disagrees.
  // When rule misses but LLM says equivalent, that is a semantic override — not a conflict.
  return rule.matched && !llm.equivalent;
}

function buildAgreedResult(
  rule: RuleScoringResult,
  llm: LlmSemanticResult,
  maxScore: number,
): PipelineResult {
  if (rule.matched && llm.equivalent) {
    return {
      score: rule.score,
      confidence: Math.max(rule.confidence, llm.confidence * 0.95),
      reason: rule.reason,
      normalizedAnswer: rule.normalizedAnswer,
      decisionType: "rule",
      needsHumanReview: false,
    };
  }

  if (!rule.matched && llm.equivalent) {
    // LLM says equivalent but rule missed — semantic match, LLM overrides
    return {
      score: maxScore,
      confidence: llm.confidence * 0.88,
      reason: llm.reason,
      normalizedAnswer: rule.normalizedAnswer,
      decisionType: "llm",
      needsHumanReview: false,
    };
  }

  // Both agree: wrong answer
  return {
    score: 0,
    confidence: rule.confidence,
    reason: rule.reason,
    normalizedAnswer: rule.normalizedAnswer,
    decisionType: rule.matched ? "rule" : "fallback",
    needsHumanReview: false,
  };
}

async function runOnce(
  input: PipelineInput,
  llmProvider: LlmProvider,
): Promise<{ rule: RuleScoringResult; llm: LlmSemanticResult; ocrResult: OcrResult }> {
  let ocrResult = await recognizeTextFromImage(input.imageBase64, {
    debugAnswerText: input.debugAnswerText,
  });

  // Role A: visual enhancement — if OCR returned nothing, ask LLM to read the image
  if (ocrResult.provider === "empty") {
    const visual = await llmProvider.recognizeFromImage(input.imageBase64, input.subject);
    if (visual.recognizedText) {
      ocrResult = {
        rawText: visual.recognizedText,
        segments: [visual.recognizedText],
        provider: "empty",
      };
    }
  }

  const rule = scorePhysicsFillBlankWithRubric(ocrResult, input.rubric);

  // Role B+C: semantic judgment for every question
  const llm = await llmProvider.judgeSemanticEquivalence(
    rule.normalizedAnswer || ocrResult.rawText,
    input.rubric.standardAnswer,
    { subject: input.subject, questionType: "fill_blank" },
  );

  return { rule, llm, ocrResult };
}

export async function runGradingPipeline(
  input: PipelineInput,
  llmProvider: LlmProvider,
): Promise<PipelineResult> {
  // Round 1
  const round1 = await runOnce(input, llmProvider);

  if (!isConflict(round1.rule, round1.llm)) {
    return buildAgreedResult(round1.rule, round1.llm, input.rubric.maxScore);
  }

  // Round 2 (retry)
  const round2 = await runOnce(input, llmProvider);

  if (!isConflict(round2.rule, round2.llm)) {
    return buildAgreedResult(round2.rule, round2.llm, input.rubric.maxScore);
  }

  // Still conflicted after retry → needs human review
  return {
    score: 0,
    confidence: CONFIDENCE_THRESHOLDS.STOP,
    reason: `规则与LLM判断冲突（重试后仍不一致）：规则=${round2.rule.matched ? "匹配" : "未匹配"}，LLM=${round2.llm.equivalent ? "等价" : "不等价"}`,
    normalizedAnswer: round2.rule.normalizedAnswer,
    decisionType: "fallback",
    needsHumanReview: true,
  };
}
