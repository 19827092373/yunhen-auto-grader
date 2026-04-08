# Docs Index

## 文档职责

- [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)
  负责统一背景、范围、参考项目吸收结论、总体推进顺序。

- [development-preparation-plan.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-preparation-plan.md)
  负责当前阶段的开发前准备工作，是接下来真正编码前的执行清单。

- [technical-design.md](/Users/huangshangfei/yunhen-auto-grader/docs/technical-design.md)
  负责正式技术设计，用于查询架构、模块职责、API 契约和风险门控。

- [yunhen-dom-notes.md](/Users/huangshangfei/yunhen-auto-grader/docs/yunhen-dom-notes.md)
  负责记录接入真实云痕页面时的 DOM 采样信息和联调方法。

- [opencli-integration.md](/Users/huangshangfei/yunhen-auto-grader/docs/opencli-integration.md)
  负责记录 `opencli` 如何作为调试层接入当前项目。

- [mock-page-usage.md](/Users/huangshangfei/yunhen-auto-grader/docs/mock-page-usage.md)
  负责说明本地 mock 阅卷联调页如何启动和使用。

## 当前阶段

- 当前阶段：`Phase 1 / Yunhen Adapter + OpenCLI 调试接入`
- 当前开发入口：[development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)
- 当前重点不在评分规则，而在页面控制、调试桥和真实平台采样。

## 阅读顺序

1. [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)
   当前主文档。压缩上下文后优先看这一份。

2. [development-preparation-plan.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-preparation-plan.md)
   开发前准备清单。当前从骨架进入正式开发前，优先按这份补齐工程底座。

3. [technical-design.md](/Users/huangshangfei/yunhen-auto-grader/docs/technical-design.md)
   正式技术方案，适合查模块边界、API 契约、实施顺序。

## 最短阅读路径

如果只恢复 1 份：

- [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)

如果准备开始实际开发：

- 先看 [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)
- 再看 [opencli-integration.md](/Users/huangshangfei/yunhen-auto-grader/docs/opencli-integration.md)

## 代码入口

- 浏览器端：[apps/browser-agent](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent)
- 服务端：[apps/grading-api](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api)
- 平台适配：[packages/platform-adapters](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters)
- 判分规则：[packages/scoring-rules](/Users/huangshangfei/yunhen-auto-grader/packages/scoring-rules)
- 共享结构：[packages/shared-schema](/Users/huangshangfei/yunhen-auto-grader/packages/shared-schema)

## 恢复开发顺序

1. 读主文档
2. 从 `platform-adapters/src/yunhen` 和 `apps/browser-agent/src/debug.ts` 继续实现页面控制与调试桥
3. 再推进 `apps/grading-api/src/routes/grade.ts` 的真实评分实现

## 当前最重要的开发事项

1. 用真实云痕页面校准 selector
2. 用 `opencli operate / record` 完成流程采样
3. 把 `/grade` 从 mock 升级为真实 OCR + 规则流水线
