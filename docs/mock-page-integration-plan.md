# Mock Page Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 提供一个集成在 `grading-api` 里的本地 mock 阅卷页，让不熟悉代码的人只需一个命令就能启动联调环境，并直接体验 `browser-agent + grading-api + yunhen adapter` 的主要流程。

**Architecture:** `grading-api` 增加 `/mock` 页面和 `/mock/browser-agent.user.js` 资源路由。mock 页自身提供题目、答题图片、分数按钮、提交和下一份动作；如果 browser-agent 产物存在，则页面自动加载它完成联调。正式运行时仍保留 userscript 方案。

**Tech Stack:** `Fastify`, `TypeScript`, inline HTML mock page, built browser-agent bundle

---

## Task 1: 增加 mock 页面路由

**Files:**
- Create: `apps/grading-api/src/routes/mock.ts`
- Create: `apps/grading-api/src/mock/page.ts`
- Modify: `apps/grading-api/src/app.ts`

- [ ] 提供 `GET /mock`
- [ ] 提供带题目、分数按钮、提交/下一份的 mock 页面
- [ ] 页面内保留日志区域和联调说明

## Task 2: 让 mock 页自动加载 browser-agent

**Files:**
- Create: `apps/grading-api/src/mock/browserAgentAsset.ts`
- Modify: `apps/grading-api/src/routes/mock.ts`

- [ ] 提供 `GET /mock/browser-agent.user.js`
- [ ] 如果本地产物存在，就让 `/mock` 自动引入
- [ ] 如果产物不存在，就给出清晰提示

## Task 3: browser-agent 兼容 mock 页

**Files:**
- Modify: `apps/browser-agent/src/userscript-banner.ts`
- Modify: `apps/browser-agent/src/bootstrap.ts`
- Modify: `packages/platform-adapters/src/yunhen/index.ts`

- [ ] 允许 userscript 在本地 mock 页运行
- [ ] mock 页支持自动提交开关
- [ ] mock 页通过 data attribute 参与 adapter.match

## Task 4: 文档与验证

**Files:**
- Modify: `README.md`
- Modify: `docs/README.md`
- Create: `docs/mock-page-usage.md`
- Create: `tests/api/mock-page.test.ts`

- [ ] 写清楚一键启动方式
- [ ] 写清楚打开 `/mock` 后如何使用
- [ ] 验证 `/mock` 页面返回正常
