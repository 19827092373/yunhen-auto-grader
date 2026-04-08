# OpenCLI Integration

本项目采用的方式不是“让 `opencli` 直接替代 browser-agent”，而是：

```text
正式运行:
browser-agent + grading-api

开发调试:
opencli + yunhen adapter
```

## 为什么这样接

原因很直接：

- 正式运行时，最稳定的控制点仍然是网页内的 userscript
- `opencli` 更适合做页面探测、录制和调试
- 如果把 `opencli` 变成正式主控层，会额外引入 daemon / bridge 依赖

所以当前项目只吸收 `opencli` 的 4 类能力：

1. 页面状态快照
2. DOM 稳定等待
3. 点击回退策略
4. 网络录制工作流

## 已吸收进项目的能力

当前已经融入这些设计：

- `waitForReady`
  在 [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/index.ts) 中增加页面准备等待，吸收 `opencli` 的 `waitForDomStable` 思路。

- `getDebugState`
  在 [base.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/base.ts) 和 [debug.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/debug.ts) 中增加页面状态快照结构，吸收 `opencli operate state` 的思路。

- `dispatchRobustClick`
  在 [debug.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/debug.ts) 中增加更强点击序列，吸收 `opencli` 的 click fallback 思路。

- 浏览器调试桥
  在 [debug.ts](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent/src/debug.ts) 中暴露 `window.__yunhenAutoGraderDebug`，便于在控制台里直接查看 adapter 状态。

## 推荐工作流

### 1. 用 opencli 看页面状态

```bash
opencli operate open "https://你的云痕阅卷页面"
opencli operate state
```

用途：

- 看当前页面有哪些交互元素
- 判断分数按钮、提交按钮是否稳定可定位

### 2. 用 opencli 执行局部调试

```bash
opencli operate get html --selector ".question-content"
opencli operate network
```

用途：

- 看题目区域实际 DOM
- 看页面加载或打分过程有没有关键请求

### 3. 用 opencli 录制一次真实提交流程

```bash
opencli record "https://你的云痕阅卷页面"
```

用途：

- 录“点分数 -> 提交 -> 下一份”过程
- 判断平台是否存在可直接复用的接口

## 如何回填到项目

`opencli` 的结果最终要落回这些文件：

- [selectors.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/selectors.ts)
- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/index.ts)
- [yunhen-dom-notes.md](/Users/huangshangfei/yunhen-auto-grader/docs/yunhen-dom-notes.md)

回填方式：

1. 先用 `opencli operate state` 观察交互元素
2. 再用 `opencli record` 看是否存在稳定请求
3. 把确认过的 DOM / 请求线索写回 `selectors.ts` 和文档

## 当前控制台调试入口

在已注入 userscript 的页面里，可以直接在浏览器控制台执行：

```js
await window.__yunhenAutoGraderDebug.getState()
await window.__yunhenAutoGraderDebug.waitForReady()
await window.__yunhenAutoGraderDebug.captureQuestion()
```

这套能力用于：

- 看 selector 命中情况
- 看页面是否处于 busy 状态
- 看当前题号、满分、分数按钮文本
