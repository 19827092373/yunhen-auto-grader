# OpenCLI Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 `opencli` 的浏览器控制方法和调试工作流吸收进 `Yunhen Auto Grader`，增强页面状态诊断、等待策略、点击稳定性和真实页面采样能力，同时保持正式运行链路仍然是 `browser-agent + grading-api`。

**Architecture:** `opencli` 不作为正式执行主控层，而是作为调试与采样层接入。项目内部只吸收它的 4 类能力：页面状态快照、DOM 稳定等待、点击回退策略、网络录制工作流。正式运行仍由 userscript 在页面内控制。

**Tech Stack:** `Tampermonkey`, `TypeScript`, `opencli`, `browser-agent`, `platform-adapters`

---

## Task 1: 引入 opencli 接入文档

**Files:**
- Create: `docs/opencli-integration.md`
- Modify: `docs/README.md`
- Modify: `README.md`

- [ ] 说明为什么 `opencli` 是调试层，不是正式主控层
- [ ] 记录 `probe / operate / record` 在本项目中的使用方式
- [ ] 记录与 `yunhen adapter` 的边界关系

## Task 2: 吸收 opencli 的 state / wait 思路

**Files:**
- Modify: `packages/platform-adapters/src/base.ts`
- Modify: `packages/platform-adapters/src/yunhen/index.ts`
- Create: `packages/platform-adapters/src/yunhen/debug.ts`

- [ ] 为 adapter 增加页面调试快照结构
- [ ] 为 adapter 增加 `waitForReady` 能力
- [ ] 为 adapter 增加 selector 命中和按钮计数诊断

## Task 3: 吸收 opencli 的 click fallback 思路

**Files:**
- Modify: `packages/platform-adapters/src/yunhen/index.ts`

- [ ] 点击先尝试 DOM click
- [ ] 如果失败或不稳定，回退为更强的鼠标事件序列
- [ ] 失败时返回更可定位的调试信息

## Task 4: 为 browser-agent 增加调试桥

**Files:**
- Create: `apps/browser-agent/src/debug.ts`
- Modify: `apps/browser-agent/src/bootstrap.ts`
- Modify: `apps/browser-agent/src/panel.ts`

- [ ] 暴露 `window.__yunhenAutoGraderDebug`
- [ ] 支持在控制台查看 adapter state
- [ ] 支持手工触发采样和状态刷新

## Task 5: 补充 opencli 工作流文档

**Files:**
- Modify: `docs/yunhen-dom-notes.md`
- Create: `docs/opencli-integration.md`

- [ ] 写清楚如何用 `opencli operate state` 看页面元素
- [ ] 写清楚如何用 `opencli record` 录提交流程
- [ ] 写清楚如何把结果回填到 `selectors.ts`
