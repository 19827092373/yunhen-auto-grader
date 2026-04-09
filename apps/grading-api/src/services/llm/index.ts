import type { EnvConfig } from "../../config/env";
import type { LlmProvider } from "./types";
import { OpenAiCompatProvider } from "./openaiCompat";
import { GeminiProvider } from "./gemini";

export type { LlmProvider, LlmVisualResult, LlmSemanticResult } from "./types";

class MockLlmProvider implements LlmProvider {
  async recognizeFromImage(_imageBase64: string, _subject: string) {
    return { recognizedText: "", confidence: 0.1 };
  }
  async judgeSemanticEquivalence(
    _studentAnswer: string,
    _standardAnswer: string,
    _context: { subject: string; questionType: string },
  ) {
    return { equivalent: false, partialCredit: false, confidence: 0.5, reason: "mock provider" };
  }
}

export function resolveProvider(config: EnvConfig): LlmProvider {
  if (config.llmProvider === "mock" || !config.llmApiKey) {
    return new MockLlmProvider();
  }
  if (config.llmProvider === "gemini") {
    return new GeminiProvider({ apiKey: config.llmApiKey, model: config.llmModel });
  }
  // Default: any OpenAI-compatible endpoint (qwen, volcengine, openai, etc.)
  return new OpenAiCompatProvider({
    apiKey: config.llmApiKey,
    baseURL: config.llmBaseUrl,
    model: config.llmModel,
  });
}
