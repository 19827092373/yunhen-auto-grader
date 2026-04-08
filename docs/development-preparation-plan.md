# Development Preparation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把当前纯骨架状态整理成可开发、可联调、可验证的工程底座，为后续实现 `云痕页面抓图 -> grading-api 返回分数 -> 自动点击提交` 做准备。

**Architecture:** 先完成 monorepo 工程基线，再分别补齐 `shared-schema`、`platform-adapters`、`scoring-rules`、`grading-api`、`browser-agent` 的最小运行能力，最后建立本地联调与日志约定。此阶段不追求业务效果，只解决“能开发、能跑、能测、能调试”的问题。

**Tech Stack:** `pnpm workspace`, `TypeScript`, `Fastify`, `zod`, `tsup` 或 `tsx`, `vitest`, `Tampermonkey userscript`

---

## 1. 当前准备度评估

当前仓库已经有文档和目录骨架，但还不具备直接开发条件，主要缺口如下：

- 缺少统一 `tsconfig`，当前各包只有占位 `package.json`
- 缺少真实构建链，`typecheck` 和 `dev` 还是 placeholder
- 缺少共享依赖约束，包之间还没有稳定 import / export 边界
- 缺少 `.env.example` 和 provider 配置约束
- 缺少测试基线，无法验证 schema、规则和 API
- 缺少 browser-agent 产物方案，当前没有 userscript 构建输出
- 缺少云痕 DOM 采样和联调约定，后续 adapter 容易反复返工

结论：

- 当前状态适合继续设计，不适合直接进入业务实现
- 先做 Phase 0 开发前准备，之后再进入 Phase 1 功能实现

## 2. Phase 0 固定决策

开发前准备阶段，先把以下决策锁定，避免后面重做：

1. 包管理使用 `pnpm workspace`
2. 全仓库统一使用 `TypeScript + ESM`
3. 服务端本地开发使用 `tsx watch`
4. 共享包使用 `tsup` 构建 `dist`
5. 测试先用 `vitest`
6. API 校验使用 `zod`
7. browser-agent 第一阶段使用 `Tampermonkey + 构建产物复制`
8. 云端 OCR / LLM 先通过 provider adapter 抽象，不在 Phase 0 绑定具体厂商

## 3. Phase 0 目标产物

完成本阶段后，仓库应该具备这些能力：

- `pnpm install` 后能完成 workspace 安装
- `pnpm typecheck` 真正执行 TypeScript 检查
- `pnpm test` 能跑最小测试集
- `pnpm --filter grading-api dev` 能启动本地 API
- `pnpm --filter browser-agent build` 能产出 userscript 文件
- `shared-schema`、`platform-adapters`、`scoring-rules` 有稳定导出入口
- `.env.example` 明确 API 运行所需变量
- `docs` 中有本地联调方法和云痕 DOM 采样说明
- git 仓库已初始化，并具备可持续提交的版本管理约束

## 3.1 版本管理约束

Phase 0 期间固定采用以下规则：

1. 仓库分支使用 `main`
2. 每完成一个独立基线能力就提交一次，不把所有改动压成一个大提交
3. 优先按能力拆提交：
   - `chore: add workspace baseline`
   - `feat: add shared schema package`
   - `feat: add grading api scaffold`
4. 只有通过对应验证后才提交
5. `.env`、构建产物、日志文件不纳入版本管理

## 4. 推荐文件结构增补

Phase 0 结束前，建议把仓库补成下面这样：

```text
yunhen-auto-grader/
├─ apps/
│  ├─ browser-agent/
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  ├─ tsup.config.ts
│  │  ├─ src/
│  │  │  ├─ bootstrap.ts
│  │  │  ├─ api.ts
│  │  │  ├─ panel.ts
│  │  │  ├─ state.ts
│  │  │  └─ userscript-banner.ts
│  └─ grading-api/
│     ├─ package.json
│     ├─ tsconfig.json
│     ├─ src/
│     │  ├─ server.ts
│     │  ├─ routes/
│     │  ├─ services/
│     │  ├─ providers/
│     │  └─ config/
├─ packages/
│  ├─ shared-schema/
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  └─ src/index.ts
│  ├─ platform-adapters/
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  └─ src/
│  └─ scoring-rules/
│     ├─ package.json
│     ├─ tsconfig.json
│     └─ src/
├─ tests/
│  ├─ schema/
│  ├─ rules/
│  └─ api/
├─ docs/
│  ├─ development-master-guide.md
│  ├─ development-preparation-plan.md
│  ├─ technical-design.md
│  └─ yunhen-dom-notes.md
├─ tsconfig.base.json
├─ tsconfig.json
├─ vitest.workspace.ts
├─ .env.example
└─ pnpm-workspace.yaml
```

## 5. 执行顺序

### Task 1: Root 工程基线

**Files:**
- Create: `tsconfig.base.json`
- Create: `tsconfig.json`
- Create: `vitest.workspace.ts`
- Modify: `package.json`
- Modify: `pnpm-workspace.yaml`
- Modify: `.gitignore`

- [x] **Step 1: 补齐根脚本**

把根 `package.json` 脚本补到可执行状态，至少包含：

```json
{
  "scripts": {
    "build": "pnpm -r build",
    "dev:browser-agent": "pnpm --filter browser-agent dev",
    "dev:grading-api": "pnpm --filter grading-api dev",
    "typecheck": "pnpm -r typecheck",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [x] **Step 2: 建立统一 TypeScript 基线**

新增根 `tsconfig.base.json`，至少约束：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": []
  }
}
```

- [x] **Step 3: 建立 workspace 测试入口**

新增 `vitest.workspace.ts`，先只聚合：

```ts
import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  "./packages/shared-schema",
  "./packages/scoring-rules",
  "./apps/grading-api",
]);
```

- [x] **Step 4: 安装第一批基础依赖**

Run:

```bash
pnpm install
pnpm add -Dw typescript tsx tsup vitest @types/node
```

Expected:

- 根依赖安装完成
- workspace 能识别全部子包

### Task 2: shared-schema 变成真实共享包

**Files:**
- Modify: `packages/shared-schema/package.json`
- Create: `packages/shared-schema/tsconfig.json`
- Modify: `packages/shared-schema/src/index.ts`
- Create: `packages/shared-schema/vitest.config.ts`
- Test: `tests/schema/shared-schema.test.ts`

- [x] **Step 1: 设定 shared-schema 导出边界**

`package.json` 至少包含：

```json
{
  "name": "@yunhen/shared-schema",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  }
}
```

- [x] **Step 2: 把类型升级成 zod schema + inferred types**

目标结构：

```ts
export const gradeRequestSchema = z.object({ /* ... */ });
export const gradeResponseSchema = z.object({ /* ... */ });

export type GradeRequest = z.infer<typeof gradeRequestSchema>;
export type GradeResponse = z.infer<typeof gradeResponseSchema>;
```

- [x] **Step 3: 写最小测试**

测试至少覆盖：

```ts
it("accepts valid grade request", () => {});
it("rejects invalid platform value", () => {});
it("accepts valid grade response", () => {});
```

### Task 3: platform-adapters 解除循环依赖风险

**Files:**
- Modify: `packages/platform-adapters/package.json`
- Create: `packages/platform-adapters/tsconfig.json`
- Modify: `packages/platform-adapters/src/base.ts`
- Modify: `packages/platform-adapters/src/yunhen/index.ts`
- Modify: `apps/browser-agent/src/types.ts`

- [x] **Step 1: 移除 adapter 对 app 内部类型的反向引用**

当前 `platform-adapters/src/base.ts` 依赖 `apps/browser-agent/src/types`，这是错误方向。应改为：

```ts
export interface CurrentQuestionPayload {
  questionId: string;
  maxScore: number;
  imageBase64: string;
  studentId?: string;
}

export interface ApplyScoreResult {
  ok: boolean;
  message?: string;
}
```

- [x] **Step 2: app 侧改为消费 package 类型**

`apps/browser-agent/src/types.ts` 应只保留浏览器执行器私有状态，不再定义公共 adapter contract。

- [x] **Step 3: 为 yunhen adapter 预留 DOM 选择器注入点**

接口至少固定到：

```ts
export interface PlatformAdapter {
  match(): boolean;
  getCurrentQuestion(): Promise<CurrentQuestionPayload>;
  applyScore(score: number): Promise<ApplyScoreResult>;
  submit(): Promise<void>;
  next(): Promise<void>;
}
```

### Task 4: scoring-rules 变成可单测的纯函数包

**Files:**
- Modify: `packages/scoring-rules/package.json`
- Create: `packages/scoring-rules/tsconfig.json`
- Modify: `packages/scoring-rules/src/physics/index.ts`
- Create: `tests/rules/physics-normalize.test.ts`

- [x] **Step 1: 固定导出结构**

至少导出：

```ts
export function normalizePhysicsAnswer(raw: string): string;
export function evaluatePhysicsFillBlank(raw: string): {
  normalizedAnswer: string;
  matched: boolean;
};
```

- [x] **Step 2: 把第一批可验证规则写成测试**

先测最基础清洗，不碰复杂业务：

```ts
it("trims whitespace", () => {});
it("collapses inner whitespace", () => {});
it("keeps unit strings for later matching", () => {});
```

- [x] **Step 3: 保持规则层纯净**

本包禁止：

- 直接访问网络 API
- 直接调用 DOM
- 直接记录数据库

### Task 5: grading-api 建立最小可运行服务

**Files:**
- Modify: `apps/grading-api/package.json`
- Create: `apps/grading-api/tsconfig.json`
- Create: `apps/grading-api/src/app.ts`
- Modify: `apps/grading-api/src/server.ts`
- Modify: `apps/grading-api/src/routes/grade.ts`
- Create: `apps/grading-api/src/routes/health.ts`
- Create: `apps/grading-api/src/config/env.ts`
- Create: `tests/api/grade-route.test.ts`

- [x] **Step 1: 固定 Fastify 启动入口**

建议拆分：

```ts
export function buildServer() {
  const app = Fastify();
  app.get("/health", async () => ({ ok: true }));
  app.post("/grade", async (request, reply) => { /* ... */ });
  return app;
}
```

- [x] **Step 2: 先返回固定测试分数**

`/grade` 第一版只做：

```ts
return {
  score: request.maxScore,
  confidence: 0.99,
  reason: "Preparation mode mock result",
  normalizedAnswer: "",
  decisionType: "fallback",
  traceId: `trace_${Date.now()}`
};
```

- [x] **Step 3: 补环境变量约束**

`.env.example` 至少包含：

```dotenv
PORT=8787
LOG_LEVEL=info
OCR_PROVIDER=mock
LLM_PROVIDER=mock
```

### Task 6: browser-agent 建立可构建 userscript

**Files:**
- Modify: `apps/browser-agent/package.json`
- Create: `apps/browser-agent/tsconfig.json`
- Create: `apps/browser-agent/tsup.config.ts`
- Modify: `apps/browser-agent/src/bootstrap.ts`
- Create: `apps/browser-agent/src/panel.ts`
- Create: `apps/browser-agent/src/state.ts`

- [x] **Step 1: 固定 userscript 构建方式**

目标命令：

```bash
pnpm --filter browser-agent build
```

产物目标：

- `apps/browser-agent/dist/yunhen-grading.user.js`

- [x] **Step 2: bootstrap 先完成最小闭环**

第一版流程只保留：

```ts
if (!adapter.match()) return;
const current = await adapter.getCurrentQuestion();
const result = await requestGrade(...);
await adapter.applyScore(result.score);
```

- [x] **Step 3: 提交动作加显式开关**

Phase 0 不默认自动提交，应保留：

```ts
const AUTO_SUBMIT = false;
```

### Task 7: 建立联调与采样约定

**Files:**
- Create: `docs/yunhen-dom-notes.md`
- Modify: `docs/README.md`
- Modify: `docs/development-master-guide.md`

- [x] **Step 1: 写清楚需要从真实页面采哪些 DOM 信息**

至少记录：

- 题目容器
- 答题图片区
- 分数按钮
- 提交按钮
- 下一份按钮
- 页面 loading 标识

- [x] **Step 2: 写清楚本地联调方法**

至少包含：

```bash
pnpm --filter grading-api dev
pnpm --filter browser-agent build
```

以及：

- 如何把 userscript 装进 Tampermonkey
- 如何观察浏览器 console log
- 如何对照 API `/health`

### Task 8: Phase 0 完成验收

**Files:**
- Modify: `docs/development-preparation-plan.md`

- [x] **Step 1: 逐项勾选完成情况**

Phase 0 只有在下面都满足时才算完成：

- `pnpm install` 成功
- `pnpm typecheck` 成功
- `pnpm test` 成功
- `grading-api` 本地可启动
- `browser-agent` 能构建 userscript
- 文档能指导一次完整本地联调

- [x] **Step 2: 冻结进入 Phase 1 的入口**

只有完成 Phase 0，才进入下一阶段：

- `yunhen adapter` 真实 DOM 选择器
- `POST /grade` 真正接 OCR / 规则
- `applyScore -> submit -> next` 自动化闭环

## 6. Phase 1 入口

Phase 0 完成后，下一阶段按这个顺序推进：

1. 实现 `yunhen` 真实 DOM adapter
2. 实现 `/grade` mock 之外的真实评分流水线
3. 打通 `抓图 -> 返回分数 -> 点击分数 -> 提交`

## 7. 当前建议

当前最合理的动作不是直接写判分逻辑，而是先做这 3 件事：

1. 建立 workspace 工程基线
2. 建立 `grading-api` 和 `browser-agent` 的真实运行命令
3. 消除 package 间错误依赖方向

这 3 件事做完后，后续开发会稳定很多。
