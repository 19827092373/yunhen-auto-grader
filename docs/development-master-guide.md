# Yunhen Auto Grader Development Master Guide

更新时间：2026-04-08

## 状态

- 这是当前项目的主文档。
- 后续压缩上下文后，优先回到这份文档继续开发。
- 当前开发阶段是 `Phase 1 / Yunhen Adapter + OpenCLI 调试接入`。

本文档是后续开发的主文档。

## 用途

- 把前面调研、技术栈分析、方案吸收和正式项目设计合并成一份可执行文档。
- 后续开发时尽量只看这一份，不在多份研究文档之间来回跳。

---

## 0. 快速恢复

如果上下文已经压缩，按下面顺序恢复：

1. 看本文件
2. 看 [development-preparation-plan.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-preparation-plan.md)
3. 看 [technical-design.md](/Users/huangshangfei/yunhen-auto-grader/docs/technical-design.md)
4. 看当前骨架：
   - [apps/browser-agent](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent)
   - [apps/grading-api](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api)
   - [packages/platform-adapters](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters)
5. 当前先按准备计划补齐：
   - workspace 工程基线
   - grading-api / browser-agent 真实运行命令
   - package 间依赖方向修正
6. Phase 0 完成后再继续做：
   - `yunhen adapter` 的真实 DOM 选择器
   - `grading-api` 的固定测试分数接口
   - 抓图 -> 返回分数 -> 自动点击提交的最小闭环

## 0.1 文档分工

- 本文档：统一背景、边界、路线和推进顺序
- [development-preparation-plan.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-preparation-plan.md)：当前执行清单
- [technical-design.md](/Users/huangshangfei/yunhen-auto-grader/docs/technical-design.md)：架构与接口查询文档

---

## 1. 项目定义

`Yunhen Auto Grader` 是一个运行在网络阅卷平台网页上的 AI 阅卷执行器。

第一阶段目标：

- 平台：云痕大数据
- 科目：物理
- 题型：填空题
- 交付形态：浏览器脚本 + 云端评分 API

第一阶段不做：

- 作文、简答题、数学步骤题
- 多平台通吃
- 本地模型部署
- 独立桌面工作台
- LMS / 教学平台

一句话定义：

`在云痕大数据网页中自动抓取当前题图，调用云端 OCR 和评分服务，返回结构化分数结果后，自动点击分数按钮并提交。`

---

## 2. 为什么做成这个形态

用户已经明确约束：

- 希望尽量用网络 API，而不是本地模型
- 不希望对最终使用者有高安装门槛
- 目标不仅是“AI 评分”，还包括“网页按钮点击与提交”

因此最合理的方案不是桌面重应用，也不是本地模型工作台，而是：

```text
浏览器执行器
  + 云端评分 API
  + 规则优先判分
  + LLM 兜底
  + 风险门控
```

---

## 3. 从四个参考项目里吸收什么

### 3.1 `yangkunde/zhixue-grading`

吸收：

- 油猴注入
- 页面悬浮控制面板
- 浏览器截图并发给后端
- 返回结果后在页面回填/覆盖

不吸收：

- 单次多模态模型硬评分整题
- 没有 `confidence` 的自动化流程
- 没有平台 adapter 的写死实现

结论：

- 只借网页执行器层

### 3.2 `BobH233/NeuroMark`

吸收：

- 服务分层
- Prompt / Schema / Service 分离
- 任务和日志体系
- 结构化模型输出校验

不吸收：

- Electron 桌面壳
- 本地原生扫描依赖
- 本地优先完整工作台形态

结论：

- 只借工程组织和服务结构

### 3.3 `Simona0212/MMStar`

吸收：

- 评分结果严格结构化
- `score + reason` 输出契约
- 教师复核意识

不吸收：

- 整个 Django 教学平台壳
- 重后台业务模型

结论：

- 只借评分契约和输出规范

### 3.4 `vkgo/OCRAutoScore`

吸收：

- OCR 之后必须有归一化层
- 规则优先判分
- OCR 结果纠偏思路
- 按题型拆模块

不吸收：

- 重本地模型依赖
- 面向整张卷图的重型本地流水线

结论：

- 只借 OCR/规则方法论

---

## 4. 最终架构

```text
云痕大数据网页
  -> browser-agent
     -> 检测页面
     -> 抓取当前题图 / 题号 / 满分
     -> 请求 grading-api
     -> 自动点击分数按钮
     -> 自动点击提交 / 下一份
     -> 记录前端日志

grading-api
  -> OCR provider
  -> normalization service
  -> rule scoring service
  -> llm scoring fallback
  -> confidence gate
  -> audit log service

配置与规则
  -> platform adapters
  -> scoring rules
  -> prompt templates
```

---

## 5. Monorepo 结构

项目根目录：

- [yunhen-auto-grader](/Users/huangshangfei/yunhen-auto-grader)

结构：

```text
yunhen-auto-grader/
├─ apps/
│  ├─ browser-agent/
│  └─ grading-api/
├─ packages/
│  ├─ shared-schema/
│  ├─ platform-adapters/
│  └─ scoring-rules/
└─ docs/
   ├─ technical-design.md
   └─ development-master-guide.md
```

职责：

- `apps/browser-agent`
  浏览器执行器，负责页面控制和提交流程
- `apps/grading-api`
  云端评分服务
- `packages/shared-schema`
  共享请求/响应结构
- `packages/platform-adapters`
  平台 DOM 适配
- `packages/scoring-rules`
  物理填空题规则与归一化

---

## 6. 关键模块说明

### 6.1 browser-agent

关键文件：

- [bootstrap.ts](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent/src/bootstrap.ts)
- [api.ts](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent/src/api.ts)
- [types.ts](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent/src/types.ts)

职责：

- 检测云痕页面
- 获取当前题目图像
- 请求评分 API
- 按结果执行：
  - 点击分数按钮
  - 点击提交
  - 点击下一份

浏览器端原则：

- 不做重识别
- 不做重判分
- 只做页面控制和轻状态管理

### 6.2 grading-api

关键文件：

- [server.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/server.ts)
- [grade.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/routes/grade.ts)
- [ocrService.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/services/ocrService.ts)
- [llmScoringService.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/services/llmScoringService.ts)

职责：

- OCR
- 归一化
- 规则判分
- LLM 兜底
- 结果输出
- 审计日志

### 6.3 shared-schema

关键文件：

- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/shared-schema/src/index.ts)

当前统一了：

- `GradeRequest`
- `GradeResponse`
- `DecisionType`

这部分后续要继续补：

- 错误响应结构
- 审计日志结构
- 前端提交流程事件结构

### 6.4 platform-adapters

关键文件：

- [base.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/base.ts)
- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/index.ts)
- [selectors.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/selectors.ts)

这是整个系统稳定性的核心之一。

原因：

- 第三方平台会改 DOM
- 不同页面的题图区域、分数按钮、提交按钮都可能变化

必须保证：

- 主流程不感知平台细节
- 平台细节全部收敛在 adapter 中

### 6.5 scoring-rules

关键文件：

- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/scoring-rules/src/physics/index.ts)

职责：

- 物理填空题答案归一化
- 同义词/关键词/单位/数字规则
- 规则优先判分

---

## 7. 评分策略

必须采用多阶段判分，不允许纯大模型直接决定自动提交。

推荐顺序：

1. OCR 获取答案文本
2. 文本归一化
3. 规则精确匹配
4. 同义词/等价表达匹配
5. LLM 兜底判分
6. confidence 风险门控

### 7.1 第一阶段支持的题型

第一版只支持：

- 数值题
- 数值 + 单位题
- 实验现象关键词题
- 器材名称题

### 7.2 为什么规则优先

物理填空题里大量答案属于：

- 数字
- 单位
- 固定名词
- 固定实验现象

这些题型规则引擎比大模型更稳。

### 7.3 LLM 兜底的职责

模型不是主判官，只负责：

- 判断是否语义等价
- 判断是否部分等价
- 输出理由
- 给出置信度

---

## 8. 风险门控

默认策略：

- `confidence >= 0.92`：允许自动点击并提交
- `0.80 <= confidence < 0.92`：暂停，等待人工处理
- `< 0.80`：强制停止

这个策略必须写进实现，不允许后续忘掉。

原因：

- 自动点击提交是不可逆动作
- 错误一旦进入平台就会造成真实评分污染

---

## 9. API 契约

### 9.1 请求结构

当前定义见：

- [shared-schema/index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/shared-schema/src/index.ts)

请求示例：

```json
{
  "platform": "yunhen",
  "subject": "physics",
  "questionType": "fill_blank",
  "questionId": "Q12",
  "maxScore": 2,
  "imageBase64": "data:image/png;base64,...",
  "rubricId": "physics_fill_blank_v1",
  "context": {
    "gradeLevel": "junior",
    "source": "browser-agent"
  }
}
```

### 9.2 响应结构

响应示例：

```json
{
  "score": 2,
  "confidence": 0.94,
  "reason": "学生答案与标准答案语义一致",
  "normalizedAnswer": "电流变大",
  "decisionType": "rule",
  "traceId": "trace_xxx"
}
```

后续建议新增：

- `ocrText`
- `matchedRuleId`
- `shouldAutoSubmit`

---

## 10. 多维评估

### 10.1 准确性

- 规则层：高
- 纯 OCR + LLM：中
- 自动提交最终可靠性取决于 `platform adapter + confidence gate`

### 10.2 推广门槛

- 浏览器脚本 + 云端 API：低
- 本地模型：高

当前路线适合推广。

### 10.3 开发复杂度

真正复杂的部分不是后端 API，而是：

- 云痕 DOM 适配
- 题图抓取稳定性
- 自动点击流程稳定性
- 页面状态判断

### 10.4 成本

成本主要来自：

- OCR 调用
- LLM 调用
- 图片传输
- 审计日志存储

优化方式：

- 规则命中后不调 LLM
- 只在必要场景调用多模态能力
- 可缓存题型规则和标准答案

### 10.5 风险

主要风险：

- 平台页面改版
- OCR 误识别
- 网络波动导致重复提交
- 平台风控
- 学生答题图上传云端的合规问题

---

## 11. 当前骨架文件清单

根目录：

- [README.md](/Users/huangshangfei/yunhen-auto-grader/README.md)
- [package.json](/Users/huangshangfei/yunhen-auto-grader/package.json)
- [pnpm-workspace.yaml](/Users/huangshangfei/yunhen-auto-grader/pnpm-workspace.yaml)

设计文档：

- [technical-design.md](/Users/huangshangfei/yunhen-auto-grader/docs/technical-design.md)
- [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)

浏览器端：

- [bootstrap.ts](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent/src/bootstrap.ts)
- [api.ts](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent/src/api.ts)
- [types.ts](/Users/huangshangfei/yunhen-auto-grader/apps/browser-agent/src/types.ts)

服务端：

- [server.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/server.ts)
- [grade.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/routes/grade.ts)
- [ocrService.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/services/ocrService.ts)
- [llmScoringService.ts](/Users/huangshangfei/yunhen-auto-grader/apps/grading-api/src/services/llmScoringService.ts)

共享结构：

- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/shared-schema/src/index.ts)

平台适配：

- [base.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/base.ts)
- [selectors.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/selectors.ts)
- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/platform-adapters/src/yunhen/index.ts)

规则层：

- [index.ts](/Users/huangshangfei/yunhen-auto-grader/packages/scoring-rules/src/physics/index.ts)

---

## 12. 推荐开发顺序

只按下面顺序推进：

### 阶段 1：打通页面闭环

目标：

- 不接真实 OCR，不接真实 LLM
- 固定返回测试分数
- 验证：
  - 页面抓图
  - 点分数按钮
  - 点提交
  - 点下一份

### 阶段 2：接 OCR

目标：

- 用网络 OCR API 打通 `图 -> 文本`
- 先不接 LLM

### 阶段 3：加规则判分

目标：

- 数值题
- 单位题
- 固定关键词题

### 阶段 4：加 LLM 兜底

目标：

- 解决部分等价表达
- 只在规则未命中时调用

### 阶段 5：加审计与回放

目标：

- traceId
- 提交日志
- 异常回放

---

## 13. 当前最重要的开发事项

如果后续继续开发，优先做这三件：

1. 实现 `yunhen adapter` 的真实 DOM 选择器和页面动作
2. 让 `grading-api` 支持固定测试分数
3. 打通一次“浏览器抓图 -> 返回分数 -> 自动提交”的完整链路

在这三件事没完成前，不要急着做：

- 多平台支持
- 多题型支持
- 桌面客户端
- 复杂后台管理

---

## 14. 结论

后续开发统一按这条原则推进：

`浏览器端只做页面执行，云端只做评分能力，规则优先判分，LLM 只做兜底，自动提交必须经过 confidence 风险门控。`

这就是当前项目最重要的技术边界。
