# Real Grading Pipeline V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 `POST /grade` 实现第一版真实评分流水线，支持“已有图片 + 题目配置库”模式下的物理填空题规则评分。

**Architecture:** 在 `grading-api` 内新增题目配置库和规则评分服务；OCR 第一版支持 `debugAnswerText` 覆盖和 SVG/mock 图像文本抽取；评分逻辑基于 `questionId + rubricId` 查配置后做归一化、接受答案匹配和分数判断。LLM 暂不接入。

**Tech Stack:** `Fastify`, `TypeScript`, `zod`, workspace packages, rule-first scoring

---

### Task 1: 扩展请求结构与测试基线

**Files:**
- Modify: `/Users/huangshangfei/yunhen-auto-grader/packages/shared-schema/src/index.ts`
- Modify: `/Users/huangshangfei/yunhen-auto-grader/tests/schema/shared-schema.test.ts`
- Modify: `/Users/huangshangfei/yunhen-auto-grader/tests/api/grade-route.test.ts`

- [ ] **Step 1: 为请求 context 增加 OCR 调试字段**
- [ ] **Step 2: 为 schema 补对应测试**
- [ ] **Step 3: 为 `/grade` 增加“匹配得分 / 不匹配得分”测试**

### Task 2: 建立 mock 题目配置库

**Files:**
- Create: `/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/rubrics/mockQuestions.ts`
- Create: `/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/rubrics/physicsFillBlankRepository.ts`
- Modify: `/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/mock/page.ts`

- [ ] **Step 1: 抽出 mock 题目定义**
- [ ] **Step 2: 为每题增加标准答案、可接受答案、分值**
- [ ] **Step 3: 让 mock 页与评分库复用同一题目源**

### Task 3: 实现第一版 OCR 输入层

**Files:**
- Modify: `/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/services/ocrService.ts`
- Create: `/Users/huangshangfei/yunhen-auto-grader/tests/api/ocr-service.test.ts`

- [ ] **Step 1: 支持 `context.debugAnswerText` 直接覆盖 OCR**
- [ ] **Step 2: 支持从 `data:image/svg+xml` 中抽取文本**
- [ ] **Step 3: 返回 `rawText + segments` 供规则层使用**

### Task 4: 实现规则评分服务

**Files:**
- Modify: `/Users/huangshangfei/yunhen-auto-grader/packages/scoring-rules/src/physics/index.ts`
- Create: `/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/services/ruleScoringService.ts`
- Create: `/Users/huangshangfei/yunhen-auto-grader/tests/rules/physics-evaluate.test.ts`

- [ ] **Step 1: 增强物理答案归一化**
- [ ] **Step 2: 支持标准答案 / 可接受答案匹配**
- [ ] **Step 3: 返回 `score/confidence/reason/normalizedAnswer`**

### Task 5: 接入 `/grade` 真实流水线

**Files:**
- Modify: `/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/routes/grade.ts`

- [ ] **Step 1: 路由内串起 OCR -> rubric lookup -> rule scoring**
- [ ] **Step 2: 配置不存在时返回 fallback**
- [ ] **Step 3: 匹配命中时返回 `decisionType: "rule"`**

### Task 6: 文档与验证

**Files:**
- Modify: `/Users/huangshangfei/yunhen-auto-grader/docs/mock-page-usage.md`
- Modify: `/Users/huangshangfei/yunhen-auto-grader/docs/technical-design.md`

- [ ] **Step 1: 记录第一版真实评分流水线范围**
- [ ] **Step 2: 记录 mock 页如何联调评分**
- [ ] **Step 3: 跑 `pnpm typecheck`、`pnpm test`、`pnpm --filter grading-api build`**
