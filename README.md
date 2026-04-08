# Yunhen Auto Grader

面向网络阅卷平台的浏览器 AI 阅卷执行器。

## 当前状态

- 当前阶段：`Phase 1 / Yunhen Adapter + OpenCLI 调试接入`
- 当前目标：先稳定页面控制和采样链路，再继续接入真实评分流水线
- 当前开发入口文档：[development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)

## 当前主文档

- [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)

## 项目目标

- 平台：云痕大数据
- 题型：物理填空题
- 形态：浏览器脚本 + 云端评分 API

## 设计原则

- 用户侧低门槛：优先油猴脚本
- 云端优先：OCR 和 LLM 走网络 API
- 规则优先：先规则判分，再模型兜底
- 风险门控：只有高置信度结果才自动提交

## 文档入口

- [docs/README.md](/Users/huangshangfei/yunhen-auto-grader/docs/README.md)：文档总索引
- [docs/development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)：主开发文档，负责统一背景、边界和推进顺序
- [docs/development-preparation-plan.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-preparation-plan.md)：当前最重要文档，负责 Phase 0 工程准备
- [docs/technical-design.md](/Users/huangshangfei/yunhen-auto-grader/docs/technical-design.md)：正式技术方案，负责查架构、模块职责、API 契约
- [docs/opencli-integration.md](/Users/huangshangfei/yunhen-auto-grader/docs/opencli-integration.md)：`opencli` 调试层接入说明
- [docs/mock-page-usage.md](/Users/huangshangfei/yunhen-auto-grader/docs/mock-page-usage.md)：本地 mock 阅卷联调页使用说明

## 目录概览

- `apps/browser-agent`：浏览器执行器
- `apps/grading-api`：云端评分服务
- `packages/shared-schema`：共享类型与校验结构
- `packages/platform-adapters`：平台适配层
- `packages/scoring-rules`：判分规则层

## 开发顺序

1. 先看 [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)
2. 优先推进 `yunhen adapter` 和 `opencli` 调试工作流
3. 再把 `/grade` 从 mock 升级到真实评分流水线

## 快速体验

```bash
pnpm mock:start
```

然后打开：

```text
http://127.0.0.1:8787/mock
```

## 版本管理

- 仓库已初始化为 git 仓库
- 当前默认分支：`main`
- 后续按小步提交推进，不把 Phase 0 压成单个超大提交

当前仓库仍是第一批代码骨架，不包含完整可运行实现。
