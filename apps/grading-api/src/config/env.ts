export type LlmProviderName = "mock" | "gemini" | "openai_compat";

export interface EnvConfig {
  port: number;
  host: string;
  logLevel: string;
  ocrProvider: string;
  llmProvider: LlmProviderName;
  llmBaseUrl: string;
  llmModel: string;
  llmApiKey: string;
}

const VALID_LLM_PROVIDERS: LlmProviderName[] = ["mock", "gemini", "openai_compat"];

export function loadEnvConfig(env = process.env): EnvConfig {
  const llmProvider = env.LLM_PROVIDER ?? "mock";
  if (!VALID_LLM_PROVIDERS.includes(llmProvider as LlmProviderName)) {
    throw new Error(
      `Invalid LLM_PROVIDER="${llmProvider}". Must be one of: ${VALID_LLM_PROVIDERS.join(", ")}.`,
    );
  }

  return {
    port: Number(env.PORT ?? 8787),
    host: env.HOST ?? "127.0.0.1",
    logLevel: env.LOG_LEVEL ?? "info",
    ocrProvider: env.OCR_PROVIDER ?? "mock",
    llmProvider: llmProvider as LlmProviderName,
    llmBaseUrl: env.LLM_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1",
    llmModel: env.LLM_MODEL ?? "qwen-vl-max",
    llmApiKey: env.LLM_API_KEY ?? "",
  };
}
