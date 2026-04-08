# Yunhen DOM Notes

当前文档用于记录后续接入真实云痕页面时需要采样的 DOM 信息。

当前代码已经提供一版候选选择器和诊断逻辑，入口在：

- [selectors.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/selectors.ts)
- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/index.ts)
- [debug.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/debug.ts)

## 需要记录的页面元素

- 题目容器
- 答题图片区
- 分数按钮组
- 提交按钮
- 下一份按钮
- loading 或切题遮罩层

## 建议采样方式

在真实阅卷页面中记录：

- 元素标签名
- class 名
- data 属性
- 文本内容
- 是否在切题后复用 DOM

## 当前适配策略

当前不是绑定单个选择器，而是：

1. 先按候选选择器数组查找元素
2. 找不到时输出诊断信息
3. 分数按钮优先按 `data-score` 匹配，再按文本匹配
4. 题号和满分优先从可见文本里解析
5. 页面操作前先等待 loading mask 消失并等待 DOM 稳定

## 配合 opencli 的采样方式

建议结合：

```bash
opencli operate open "https://你的云痕阅卷页面"
opencli operate state
opencli operate network
opencli record "https://你的云痕阅卷页面"
```

这些结果最终回填到：

- [selectors.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/selectors.ts)
- [opencli-integration.md](/Users/huangshangfei/yunhen-auto-grader/docs/opencli-integration.md)

## 本地联调方式

先启动本地 API：

```bash
pnpm --filter grading-api dev
```

再构建 userscript：

```bash
pnpm --filter browser-agent build
```

然后把产物文件导入 Tampermonkey：

- `apps/browser-agent/dist/yunhen-grading.user.js`

联调时重点观察：

- 浏览器 console 输出
- `http://127.0.0.1:8787/health` 是否可用
- `/grade` 返回是否为 mock 分数
