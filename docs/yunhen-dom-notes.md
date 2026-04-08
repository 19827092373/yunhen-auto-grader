# Yunhen DOM Notes

当前文档用于记录后续接入真实云痕页面时需要采样的 DOM 信息。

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
