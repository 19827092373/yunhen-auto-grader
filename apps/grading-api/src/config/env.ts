export interface EnvConfig {
  port: number;
  host: string;
  logLevel: string;
  ocrProvider: string;
  llmProvider: string;
  llmBaseUrl: string;
  llmModel: string;
  llmApiKey: string;
}

export function loadEnvConfig(env = process.env): EnvConfig {
  return {
    port: Number(env.PORT ?? 8787),
    host: env.HOST ?? "127.0.0.1",
    logLevel: env.LOG_LEVEL ?? "info",
    ocrProvider: env.OCR_PROVIDER ?? "mock",
    llmProvider: env.LLM_PROVIDER ?? "mock",
    llmBaseUrl: env.LLM_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1",
    llmModel: env.LLM_MODEL ?? "qwen-vl-max",
    llmApiKey: env.LLM_API_KEY ?? "",
  };
}
