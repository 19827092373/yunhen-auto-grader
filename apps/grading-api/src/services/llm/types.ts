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
