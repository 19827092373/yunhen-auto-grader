export interface LlmVisualResult {
  /** Answer text extracted from the image by the LLM */
  recognizedText: string;
  /** LLM's confidence in the extraction, 0–1 */
  confidence: number;
}

export interface LlmSemanticResult {
  /** Whether the student answer is fully equivalent to the standard answer */
  equivalent: boolean;
  /** Whether the student answer deserves partial credit (reserved for future partial scoring) */
  partialCredit: boolean;
  /** LLM's confidence in this judgment, 0–1 */
  confidence: number;
  /** One-sentence explanation */
  reason: string;
}

/**
 * Validates the raw object parsed from an LLM response.
 * Throws if types are wrong or `reason` is empty — prevents
 * `Boolean("false") === true` and silent empty-reason bugs.
 */
export function validateSemanticResult(v: unknown): LlmSemanticResult {
  if (typeof v !== "object" || v === null) {
    throw new Error(`LLM semantic result is not an object: ${JSON.stringify(v)}`);
  }
  const r = v as Record<string, unknown>;

  if (typeof r.equivalent !== "boolean") {
    throw new Error(`LLM "equivalent" must be a boolean, got: ${JSON.stringify(r.equivalent)}`);
  }
  if (typeof r.confidence !== "number") {
    throw new Error(`LLM "confidence" must be a number, got: ${JSON.stringify(r.confidence)}`);
  }
  if (typeof r.reason !== "string" || r.reason.trim() === "") {
    throw new Error(`LLM "reason" must be a non-empty string, got: ${JSON.stringify(r.reason)}`);
  }

  return {
    equivalent: r.equivalent,
    partialCredit: typeof r.partialCredit === "boolean" ? r.partialCredit : false,
    confidence: Math.min(1, Math.max(0, r.confidence)),
    reason: r.reason.trim(),
  };
}

export interface LlmProvider {
  /**
   * Extract the written answer from an answer-area image.
   * Called only when OCR returns no usable text.
   * @param imageBase64 - full data URL (e.g. "data:image/png;base64,...")
   * @param subject - e.g. "physics", used to tailor the prompt
   */
  recognizeFromImage(imageBase64: string, subject: string): Promise<LlmVisualResult>;

  /**
   * Judge whether the student answer is semantically equivalent to the standard answer.
   * Called for every question after rule scoring.
   */
  judgeSemanticEquivalence(
    studentAnswer: string,
    standardAnswer: string,
    context: { subject: string; questionType: string },
  ): Promise<LlmSemanticResult>;
}
