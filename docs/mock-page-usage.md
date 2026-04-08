# Mock Page Usage

这个页面是给不熟悉代码的人准备的本地联调入口。

## 一键启动

在项目根目录执行：

```bash
pnpm mock:start
```

它会做两件事：

1. 先构建 `browser-agent`
2. 再启动 `grading-api`

启动后，打开：

```text
http://127.0.0.1:8787/mock
```

## 你会看到什么

页面里会直接提供：

- 模拟题目
- 模拟答题图片
- 分数按钮
- 提交按钮
- 下一份按钮
- 联调日志

如果 `browser-agent` 已构建，页面会自动加载它，不需要先装 Tampermonkey。

## 适合做什么

- 联调 `yunhen adapter`
- 验证题图抓取流程
- 验证打分按钮点击
- 验证提交 / 下一份流程
- 演示整个流程给不熟悉代码的人看

## 调试入口

浏览器控制台里可直接执行：

```js
await window.__yunhenAutoGraderDebug.getState()
await window.__yunhenAutoGraderDebug.waitForReady()
await window.__yunhenAutoGraderDebug.captureQuestion()
```

## 什么时候再去碰真实云痕页面

等云痕出现真实阅卷任务后，再用这两步做最后校准：

```bash
opencli operate state
opencli record "真实云痕页面地址"
```

然后把真实 selector 回填到：

- `packages/platform-adapters/src/yunhen/selectors.ts`
