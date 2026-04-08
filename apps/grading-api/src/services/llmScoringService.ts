export interface LlmScoreResult {
  score: number;
  confidence: number;
  reason: string;
}

export async function scoreWithLlmFallback(): Promise<LlmScoreResult> {
  return {
    score: 0,
    confidence: 0,
    reason: "LLM fallback not implemented.",
  };
}
