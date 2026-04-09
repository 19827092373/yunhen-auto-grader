# LLM Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate a pluggable LLM provider into the grading pipeline with three roles: visual OCR fallback, semantic equivalence judgment, and full-review conflict detection with one-retry-then-pause escalation.

**Architecture:** `grade.ts` stays thin and delegates to a new `gradingPipelineService` that runs OCR → rule scoring → LLM visual+semantic → conflict check → retry-once → pause if still conflicted. LLM is abstracted behind a `LlmProvider` interface with two concrete implementations (`OpenAiCompatProvider` for 千问/火山引擎, `GeminiProvider`), selected via env var at startup.

**Tech Stack:** TypeScript, Fastify, `openai` npm package (OpenAI-compat), `@google/generative-ai` (Gemini), Vitest

---

## File Map

**New files:**
- `apps/grading-api/src/services/llm/types.ts` — `LlmProvider` interface + result types
- `apps/grading-api/src/services/llm/openaiCompat.ts` — 千问 / 火山引擎 implementation
- `apps/grading-api/src/services/llm/gemini.ts` — Gemini implementation
- `apps/grading-api/src/services/llm/index.ts` — `resolveProvider(config)` factory
- `apps/grading-api/src/services/gradingPipelineService.ts` — full grading pipeline

**Modified files:**
- `apps/grading-api/src/config/env.ts` — add `llmBaseUrl`, `llmModel`, `llmApiKey`
- `apps/grading-api/package.json` — add `openai`, `@google/generative-ai`
- `packages/shared-schema/src/index.ts` — add `needsHumanReview` to response schema
- `apps/grading-api/src/routes/grade.ts` — delegate to pipeline service
- `apps/browser-agent/src/bootstrap.ts` — block auto-submit when `needsHumanReview: true`

**Test files:**
- `tests/api/grading-pipeline.test.ts` — pipeline unit tests with mock LLM

---

## Task 1: Extend env config for LLM

**Files:**
- Modify: `apps/grading-api/src/config/env.ts`

- [ ] **Step 1: Update EnvConfig and loadEnvConfig**

Replace the entire file with:

```typescript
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
```

- [ ] **Step 2: Typecheck**

```bash
cd /Users/huangshangfei/yunhen-auto-grader
pnpm typecheck
```

Expected: all pass (no change to callers yet).

- [ ] **Step 3: Commit**

```bash
git add apps/grading-api/src/config/env.ts
git commit -m "feat(grading-api): add llm config fields to env"
```

---

## Task 2: Add `needsHumanReview` to shared-schema response

**Files:**
- Modify: `packages/shared-schema/src/index.ts`

- [ ] **Step 1: Add field to gradeResponseSchema**

In `packages/shared-schema/src/index.ts`, replace `gradeResponseSchema`:

```typescript
export const gradeResponseSchema = z.object({
  score: z.number().nonnegative(),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(1),
  normalizedAnswer: z.string(),
  decisionType: decisionTypeSchema,
  traceId: z.string().min(1),
  needsHumanReview: z.boolean().default(false),
});
```

- [ ] **Step 2: Run tests — verify existing tests still pass**

```bash
pnpm test
```

Expected: all 17 tests pass (`.default(false)` means callers that omit the field still parse successfully).

- [ ] **Step 3: Commit**

```bash
git add packages/shared-schema/src/index.ts
git commit -m "feat(shared-schema): add needsHumanReview to GradeResponse"
```

---

## Task 3: Create LLM provider interface and types

**Files:**
- Create: `apps/grading-api/src/services/llm/types.ts`

- [ ] **Step 1: Write the interface file**

Create `apps/grading-api/src/services/llm/types.ts`:

```typescript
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
```

- [ ] **Step 2: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add apps/grading-api/src/services/llm/types.ts
git commit -m "feat(grading-api): add LlmProvider interface"
```

---

## Task 4: Install dependencies and create OpenAiCompatProvider

**Files:**
- Modify: `apps/grading-api/package.json` (via pnpm add)
- Create: `apps/grading-api/src/services/llm/openaiCompat.ts`

- [ ] **Step 1: Add openai package**

```bash
cd /Users/huangshangfei/yunhen-auto-grader
pnpm --filter grading-api add openai
```

Expected: `openai` appears in `apps/grading-api/package.json` dependencies.

- [ ] **Step 2: Create openaiCompat.ts**

Create `apps/grading-api/src/services/llm/openaiCompat.ts`:

```typescript
import OpenAI from "openai";
import type { LlmProvider, LlmVisualResult, LlmSemanticResult } from "./types";

function parseJsonFromResponse(text: string): unknown {
  // Try direct parse first, then extract from markdown code block
  try {
    return JSON.parse(text.trim());
  } catch {
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match?.[1]) {
      return JSON.parse(match[1].trim());
    }
    throw new Error(`Could not parse JSON from LLM response: ${text.slice(0, 200)}`);
  }
}

export class OpenAiCompatProvider implements LlmProvider {
  private client: OpenAI;
  private model: string;

  constructor(opts: { apiKey: string; baseURL: string; model: string }) {
    this.client = new OpenAI({ apiKey: opts.apiKey, baseURL: opts.baseURL });
    this.model = opts.model;
  }

  async recognizeFromImage(imageBase64: string, subject: string): Promise<LlmVisualResult> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: imageBase64 } },
            {
              type: "text",
              text: `这是一道${subject}填空题的学生答题图片。请只输出图片中学生写的答案文字，不要解释，不要标点，直接输出答案内容。如果无法识别，输出空字符串。`,
            },
          ],
        },
      ],
      max_tokens: 200,
    });

    const recognizedText = response.choices[0]?.message.content?.trim() ?? "";
    return { recognizedText, confidence: recognizedText ? 0.80 : 0.20 };
  }

  async judgeSemanticEquivalence(
    studentAnswer: string,
    standardAnswer: string,
    context: { subject: string; questionType: string },
  ): Promise<LlmSemanticResult> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "user",
          content: `你是一个${context.subject}答题评分助手。

标准答案：「${standardAnswer}」
学生答案：「${studentAnswer}」
题型：${context.questionType}

请判断学生答案是否与标准答案等价。只返回以下格式的JSON（不要其他文字）：
{"equivalent": true或false, "partialCredit": true或false, "confidence": 0到1的数字, "reason": "一句话说明"}`,
        },
      ],
      max_tokens: 200,
    });

    const raw = response.choices[0]?.message.content ?? "";
    const parsed = parseJsonFromResponse(raw) as {
      equivalent: boolean;
      partialCredit: boolean;
      confidence: number;
      reason: string;
    };

    return {
      equivalent: Boolean(parsed.equivalent),
      partialCredit: Boolean(parsed.partialCredit),
      confidence: Math.min(1, Math.max(0, Number(parsed.confidence) || 0.5)),
      reason: String(parsed.reason ?? ""),
    };
  }
}
```

- [ ] **Step 3: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 4: Commit**

```bash
git add apps/grading-api/src/services/llm/openaiCompat.ts apps/grading-api/package.json pnpm-lock.yaml
git commit -m "feat(grading-api): add OpenAiCompatProvider for 千问/火山引擎"
```

---

## Task 5: Create GeminiProvider

**Files:**
- Modify: `apps/grading-api/package.json` (via pnpm add)
- Create: `apps/grading-api/src/services/llm/gemini.ts`

- [ ] **Step 1: Add @google/generative-ai package**

```bash
pnpm --filter grading-api add @google/generative-ai
```

- [ ] **Step 2: Create gemini.ts**

Create `apps/grading-api/src/services/llm/gemini.ts`:

```typescript
import { GoogleGenerativeAI } from "@google/generative-ai";
import type { LlmProvider, LlmVisualResult, LlmSemanticResult } from "./types";

function parseJsonFromResponse(text: string): unknown {
  try {
    return JSON.parse(text.trim());
  } catch {
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match?.[1]) {
      return JSON.parse(match[1].trim());
    }
    throw new Error(`Could not parse JSON from LLM response: ${text.slice(0, 200)}`);
  }
}

function extractDataUrl(imageBase64: string): { mimeType: string; data: string } | null {
  const match = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1] ?? "image/png", data: match[2] ?? "" };
}

export class GeminiProvider implements LlmProvider {
  private genAI: GoogleGenerativeAI;
  private model: string;

  constructor(opts: { apiKey: string; model: string }) {
    this.genAI = new GoogleGenerativeAI(opts.apiKey);
    this.model = opts.model;
  }

  async recognizeFromImage(imageBase64: string, subject: string): Promise<LlmVisualResult> {
    const parsed = extractDataUrl(imageBase64);
    if (!parsed) {
      return { recognizedText: "", confidence: 0.1 };
    }

    const model = this.genAI.getGenerativeModel({ model: this.model });
    const result = await model.generateContent([
      {
        inlineData: { data: parsed.data, mimeType: parsed.mimeType },
      },
      `这是一道${subject}填空题的学生答题图片。请只输出图片中学生写的答案文字，不要解释，不要标点，直接输出答案内容。如果无法识别，输出空字符串。`,
    ]);

    const recognizedText = result.response.text().trim();
    return { recognizedText, confidence: recognizedText ? 0.85 : 0.20 };
  }

  async judgeSemanticEquivalence(
    studentAnswer: string,
    standardAnswer: string,
    context: { subject: string; questionType: string },
  ): Promise<LlmSemanticResult> {
    const model = this.genAI.getGenerativeModel({ model: this.model });
    const result = await model.generateContent(
      `你是一个${context.subject}答题评分助手。

标准答案：「${standardAnswer}」
学生答案：「${studentAnswer}」
题型：${context.questionType}

请判断学生答案是否与标准答案等价。只返回以下格式的JSON（不要其他文字）：
{"equivalent": true或false, "partialCredit": true或false, "confidence": 0到1的数字, "reason": "一句话说明"}`,
    );

    const raw = result.response.text();
    const parsed = parseJsonFromResponse(raw) as {
      equivalent: boolean;
      partialCredit: boolean;
      confidence: number;
      reason: string;
    };

    return {
      equivalent: Boolean(parsed.equivalent),
      partialCredit: Boolean(parsed.partialCredit),
      confidence: Math.min(1, Math.max(0, Number(parsed.confidence) || 0.5)),
      reason: String(parsed.reason ?? ""),
    };
  }
}
```

- [ ] **Step 3: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 4: Commit**

```bash
git add apps/grading-api/src/services/llm/gemini.ts apps/grading-api/package.json pnpm-lock.yaml
git commit -m "feat(grading-api): add GeminiProvider"
```

---

## Task 6: Create resolveProvider factory

**Files:**
- Create: `apps/grading-api/src/services/llm/index.ts`

- [ ] **Step 1: Write index.ts**

Create `apps/grading-api/src/services/llm/index.ts`:

```typescript
import type { EnvConfig } from "../../config/env";
import type { LlmProvider } from "./types";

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
    const { GeminiProvider } = await import("./gemini").then((m) => m);
    // Dynamic import not allowed in sync context — use static import pattern below
    throw new Error("Use resolveProviderAsync for Gemini");
  }
  // Default: OpenAI-compatible (qwen, volcengine, openai, etc.)
  const { OpenAiCompatProvider } = require("./openaiCompat");
  return new OpenAiCompatProvider({
    apiKey: config.llmApiKey,
    baseURL: config.llmBaseUrl,
    model: config.llmModel,
  });
}
```

Wait — mixing require/dynamic import in ESM is fragile. Let me use a cleaner approach: static import all providers at the top, instantiate conditionally.

Replace the entire `apps/grading-api/src/services/llm/index.ts` with:

```typescript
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
```

- [ ] **Step 2: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add apps/grading-api/src/services/llm/index.ts
git commit -m "feat(grading-api): add resolveProvider factory"
```

---

## Task 7: Create gradingPipelineService

**Files:**
- Create: `apps/grading-api/src/services/gradingPipelineService.ts`

This is the core of the LLM integration. The pipeline runs:
1. OCR → if empty, LLM visual fills in the text (role A)
2. Rule scoring
3. LLM semantic judgment (role C: full review every question)
4. Conflict check (rule vs LLM)
5. If conflict → retry once (roles A+C again)
6. If still conflict → return `needsHumanReview: true`
7. If agree → return result (role B is covered: when rule failed but LLM says equivalent, decisionType becomes "llm")

- [ ] **Step 1: Write the pipeline service**

Create `apps/grading-api/src/services/gradingPipelineService.ts`:

```typescript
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
  return rule.matched !== llm.equivalent;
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
        provider: "empty", // keep "empty" so downstream knows it came from LLM visual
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
```

- [ ] **Step 2: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add apps/grading-api/src/services/gradingPipelineService.ts
git commit -m "feat(grading-api): add gradingPipelineService with conflict retry logic"
```

---

## Task 8: Update grade.ts to use the pipeline

**Files:**
- Modify: `apps/grading-api/src/routes/grade.ts`
- Modify: `apps/grading-api/src/app.ts` (pass llmProvider into route)

- [ ] **Step 1: Update app.ts to create and pass the LLM provider**

Replace `apps/grading-api/src/app.ts` with:

```typescript
import Fastify from "fastify";
import { loadEnvConfig } from "./config/env";
import { resolveProvider } from "./services/llm/index";
import { healthRoute } from "./routes/health";
import { gradeRoute } from "./routes/grade";
import { mockBrowserAgentRoute, mockPageRoute } from "./routes/mock";

function isZodError(err: unknown): err is { issues: Array<{ path: (string | number)[]; message: string }> } {
  return (
    typeof err === "object" &&
    err !== null &&
    "issues" in err &&
    Array.isArray((err as { issues: unknown }).issues)
  );
}

export function buildServer() {
  const config = loadEnvConfig();
  const llmProvider = resolveProvider(config);
  const app = Fastify();

  app.setErrorHandler((error, _request, reply) => {
    if (isZodError(error)) {
      return reply.status(400).send({
        error: "validation_error",
        issues: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    app.log.error(error);
    return reply.status(500).send({ error: "internal_error" });
  });

  app.get("/health", async () => healthRoute());
  app.get("/mock", async (request, reply) => mockPageRoute(request, reply));
  app.get("/mock/browser-agent.user.js", async (request, reply) =>
    mockBrowserAgentRoute(request, reply),
  );
  app.post("/grade", async (request) => {
    return gradeRoute(request.body, llmProvider);
  });

  return app;
}
```

- [ ] **Step 2: Update grade.ts to use the pipeline**

Replace `apps/grading-api/src/routes/grade.ts` with:

```typescript
import { gradeRequestSchema, type GradeResponse } from "@yunhen/shared-schema";
import { getPhysicsFillBlankRubric } from "../rubrics/physicsFillBlankRepository";
import { runGradingPipeline } from "../services/gradingPipelineService";
import type { LlmProvider } from "../services/llm/index";

export async function gradeRoute(input: unknown, llmProvider: LlmProvider): Promise<GradeResponse> {
  const request = gradeRequestSchema.parse(input);
  const traceId = `trace_${Date.now()}`;

  const rubric = getPhysicsFillBlankRubric({
    questionId: request.questionId,
    rubricId: request.rubricId,
  });

  if (!rubric) {
    return {
      score: 0,
      confidence: 0.2,
      reason: "No rubric configuration found for this question.",
      normalizedAnswer: "",
      decisionType: "fallback",
      traceId,
      needsHumanReview: false,
    };
  }

  const result = await runGradingPipeline(
    {
      imageBase64: request.imageBase64,
      rubric,
      subject: request.subject,
      debugAnswerText: request.context?.debugAnswerText,
    },
    llmProvider,
  );

  return { ...result, traceId };
}
```

- [ ] **Step 3: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 4: Run tests**

```bash
pnpm test
```

The existing `grade-route.test.ts` calls `gradeRoute(payload)` with one argument. It will fail because `gradeRoute` now requires a second `llmProvider` argument. Update the test: import `resolveProvider` from `../src/services/llm/index` and pass it with a mock config.

In `tests/api/grade-route.test.ts`, add at the top:

```typescript
import { loadEnvConfig } from "../../apps/grading-api/src/config/env";
import { resolveProvider } from "../../apps/grading-api/src/services/llm/index";
```

Then for every `gradeRoute(payload)` call, change to `gradeRoute(payload, resolveProvider(loadEnvConfig()))`.

Wait — looking at the actual test, it uses `app.inject` via `buildServer()`, not `gradeRoute` directly. So `grade-route.test.ts` does NOT need updating. The `buildServer()` change handles it internally.

Expected: all 17 tests pass.

- [ ] **Step 5: Commit**

```bash
git add apps/grading-api/src/routes/grade.ts apps/grading-api/src/app.ts
git commit -m "feat(grading-api): wire gradingPipelineService into grade route"
```

---

## Task 9: Handle needsHumanReview in browser-agent

**Files:**
- Modify: `apps/browser-agent/src/bootstrap.ts`

- [ ] **Step 1: Block auto-submit and show alert when needsHumanReview is true**

In `apps/browser-agent/src/bootstrap.ts`, replace the auto-submit block:

```typescript
    const result = await requestGrade(requestPayload, config.apiBaseUrl);
    panel.setStatus(`score=${result.score}\nconfidence=${result.confidence}`);

    if (result.needsHumanReview) {
      panel.setStatus(
        `⚠️ 需要人工审核\nscore=${result.score}\nreason=${result.reason}`,
      );
      state.setPhase("score-applied");
      // Still apply the score so the grader can see it, but do NOT auto-submit
      await adapter.applyScore(result.score);
      return;
    }

    const applyResult = await adapter.applyScore(result.score);
    state.setPhase(applyResult.ok ? "score-applied" : "score-failed");

    if (!applyResult.ok) {
      panel.setStatus(applyResult.message ?? "failed to apply score");
      return;
    }

    if (config.autoSubmit && result.confidence >= CONFIDENCE_THRESHOLDS.AUTO_SUBMIT) {
      await adapter.submit();
      await adapter.next();
      state.setPhase("submitted");
      panel.setStatus("score submitted");
    }
```

- [ ] **Step 2: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 3: Run tests**

```bash
pnpm test
```

Expected: all pass.

- [ ] **Step 4: Commit**

```bash
git add apps/browser-agent/src/bootstrap.ts
git commit -m "feat(browser-agent): block auto-submit and show alert for needsHumanReview"
```

---

## Task 10: Pipeline unit tests with mock LLM

**Files:**
- Create: `tests/api/grading-pipeline.test.ts`

- [ ] **Step 1: Write failing tests first**

Create `tests/api/grading-pipeline.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { runGradingPipeline } from "../../apps/grading-api/src/services/gradingPipelineService";
import type { LlmProvider } from "../../apps/grading-api/src/services/llm/types";
import type { PhysicsFillBlankRubric } from "../../apps/grading-api/src/rubrics/physicsFillBlankRepository";

const TEST_RUBRIC: PhysicsFillBlankRubric = {
  questionId: "Q1",
  rubricId: "test_v1",
  prompt: "电路中电流的大小？",
  standardAnswer: "2A",
  acceptedAnswers: ["两安", "2安"],
  maxScore: 2,
};

function makeMockLlm(overrides: Partial<LlmProvider> = {}): LlmProvider {
  return {
    recognizeFromImage: async () => ({ recognizedText: "", confidence: 0.1 }),
    judgeSemanticEquivalence: async () => ({
      equivalent: false,
      partialCredit: false,
      confidence: 0.9,
      reason: "不等价",
    }),
    ...overrides,
  };
}

describe("runGradingPipeline", () => {
  it("returns rule result when rule matches and LLM agrees", async () => {
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: true,
        partialCredit: false,
        confidence: 0.95,
        reason: "等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "2A",
      },
      llm,
    );

    expect(result.score).toBe(2);
    expect(result.decisionType).toBe("rule");
    expect(result.needsHumanReview).toBe(false);
  });

  it("returns llm result when rule misses but LLM says equivalent", async () => {
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: true,
        partialCredit: false,
        confidence: 0.88,
        reason: "语义等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "两安培",  // not in acceptedAnswers, rule will miss
      },
      llm,
    );

    expect(result.score).toBe(2);
    expect(result.decisionType).toBe("llm");
    expect(result.needsHumanReview).toBe(false);
  });

  it("returns zero score when both rule and LLM agree answer is wrong", async () => {
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: false,
        partialCredit: false,
        confidence: 0.9,
        reason: "不等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "5A",
      },
      llm,
    );

    expect(result.score).toBe(0);
    expect(result.needsHumanReview).toBe(false);
  });

  it("returns needsHumanReview when rule and LLM conflict after retry", async () => {
    // Rule will match (debugAnswerText = "2A"), LLM always says not equivalent
    const llm = makeMockLlm({
      judgeSemanticEquivalence: async () => ({
        equivalent: false,
        partialCredit: false,
        confidence: 0.9,
        reason: "LLM says no",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",
        rubric: TEST_RUBRIC,
        subject: "physics",
        debugAnswerText: "2A",
      },
      llm,
    );

    expect(result.needsHumanReview).toBe(true);
    expect(result.score).toBe(0);
    expect(result.decisionType).toBe("fallback");
  });

  it("uses LLM visual text when OCR is empty", async () => {
    const llm = makeMockLlm({
      recognizeFromImage: async () => ({ recognizedText: "2A", confidence: 0.85 }),
      judgeSemanticEquivalence: async () => ({
        equivalent: true,
        partialCredit: false,
        confidence: 0.9,
        reason: "等价",
      }),
    });

    const result = await runGradingPipeline(
      {
        imageBase64: "data:image/png;base64,fake",  // not SVG, so OCR returns empty
        rubric: TEST_RUBRIC,
        subject: "physics",
        // no debugAnswerText → OCR will return empty → triggers LLM visual
      },
      llm,
    );

    // LLM visual returned "2A" → rule matches → LLM confirms → score = 2
    expect(result.score).toBe(2);
    expect(result.needsHumanReview).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they pass**

```bash
pnpm test
```

Expected: 5 new tests pass, total test count increases by 5.

- [ ] **Step 3: Commit**

```bash
git add tests/api/grading-pipeline.test.ts
git commit -m "test(grading-api): add pipeline unit tests with mock LLM provider"
```

---

## Self-Review

**Spec coverage check:**

| Requirement | Covered by |
|---|---|
| (A) Visual enhancement when OCR empty | Task 7 `runOnce` — provider === "empty" branch |
| (B) Semantic judgment when rule fails | Task 7 `buildAgreedResult` — `!rule.matched && llm.equivalent` branch |
| (C) Full review every question | Task 7 — LLM always called in `runOnce` |
| Conflict → retry once → pause | Task 7 `runGradingPipeline` two-round logic |
| 千问/火山引擎 provider | Task 4 `OpenAiCompatProvider` |
| Gemini provider | Task 5 `GeminiProvider` |
| Provider selection via env | Task 6 `resolveProvider` |
| `needsHumanReview` in response | Task 2 schema change + Task 9 browser-agent |
| No auto-submit when needsHumanReview | Task 9 bootstrap.ts |

**Placeholder scan:** None found.

**Type consistency:** `LlmProvider`, `LlmVisualResult`, `LlmSemanticResult` defined in Task 3 and used consistently in Tasks 4, 5, 6, 7. `PipelineInput` / `PipelineResult` defined and used in Tasks 7 and 8. `PhysicsFillBlankRubric` imported from existing repository in Tasks 7 and 10.
