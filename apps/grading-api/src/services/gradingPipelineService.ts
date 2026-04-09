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

interface Evidence {
  rule: RuleScoringResult;
  ocrResult: OcrResult;
  studentText: string;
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

/**
 * Prepare OCR + rule evidence once. LLM visual fallback is included here so
 * conflict retries only redo the cheap semantic judgment, not the expensive OCR.
 */
async function prepareEvidence(
  input: PipelineInput,
  llmProvider: LlmProvider,
): Promise<Evidence> {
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
        provider: "llm_visual",
      };
    }
  }

  const rule = scorePhysicsFillBlankWithRubric(ocrResult, input.rubric);
  const studentText = rule.normalizedAnswer || ocrResult.rawText;

  return { rule, ocrResult, studentText };
}

export async function runGradingPipeline(
  input: PipelineInput,
  llmProvider: LlmProvider,
): Promise<PipelineResult> {
  const evidence = await prepareEvidence(input, llmProvider);

  const judgeArgs: [string, string, { subject: string; questionType: string }] = [
    evidence.studentText,
    input.rubric.standardAnswer,
    { subject: input.subject, questionType: "fill_blank" },
  ];

  // Round 1: semantic judgment
  const llm1 = await llmProvider.judgeSemanticEquivalence(...judgeArgs);

  if (!isConflict(evidence.rule, llm1)) {
    return buildAgreedResult(evidence.rule, llm1, input.rubric.maxScore);
  }

  // Round 2: retry semantic only — OCR and rule scoring already done above
  const llm2 = await llmProvider.judgeSemanticEquivalence(...judgeArgs);

  if (!isConflict(evidence.rule, llm2)) {
    return buildAgreedResult(evidence.rule, llm2, input.rubric.maxScore);
  }

  // Still conflicted after retry → needs human review
  return {
    score: 0,
    confidence: CONFIDENCE_THRESHOLDS.STOP,
    reason: `规则与LLM判断冲突（重试后仍不一致）：规则=${evidence.rule.matched ? "匹配" : "未匹配"}，LLM=${llm2.equivalent ? "等价" : "不等价"}`,
    normalizedAnswer: evidence.rule.normalizedAnswer,
    decisionType: "fallback",
    needsHumanReview: true,
  };
}
