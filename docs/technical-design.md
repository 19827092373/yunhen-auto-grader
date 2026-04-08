# Yunhen Auto Grader Technical Design

更新时间：2026-04-08

说明：

- 这是正式技术方案文档。
- 当前开发时，优先阅读 [development-master-guide.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-master-guide.md)。
- 当前如果是准备进入编码，先执行 [development-preparation-plan.md](/Users/huangshangfei/yunhen-auto-grader/docs/development-preparation-plan.md)。
- 本文档更适合查架构、模块职责、API 契约和实施边界。

## 1. 目标

本项目要解决的问题是：

在云痕大数据等网络阅卷平台上，自动获取当前填空题答题图，调用云端 OCR 与 AI 评分服务，得到结构化评分结果后，在网页上自动点击对应分数按钮并提交。

第一阶段目标：

- 只支持 `云痕大数据`
- 只支持 `物理填空题`
- 只支持 `单题评分 -> 自动点击 -> 自动提交`

不在第一阶段范围内：

- 作文、简答题、数学步骤题
- 多平台同时支持
- 本地模型部署
- 独立 LMS 或桌面工作台

## 2. 核心原则

1. 规则优先，不做纯大模型自动评分。
2. 浏览器端只负责页面控制，不承担重识别逻辑。
3. 云端服务统一处理 OCR、归一化、规则判分和 LLM 兜底。
4. 所有自动提交都必须经过 `confidence` 风险门控。
5. 每次评分与提交都必须保留审计日志。

## 3. 整体架构

```text
云痕大数据网页
  -> browser-agent
     -> 抓取题图 / 题号 / 满分
     -> 请求 grading-api
     -> 自动点击分数按钮
     -> 自动点击提交 / 下一份
     -> 记录前端日志

grading-api
  -> OCR Provider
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

## 4. 模块设计

### 4.1 browser-agent

职责：

- 识别是否处于云痕阅卷页面
- 抓取当前题目图像
- 获取题号、满分、页面状态
- 调用 `POST /grade`
- 根据结果执行 `applyScore -> submit -> next`
- 低置信度或异常时暂停

关键约束：

- 不直接调用 OCR
- 不直接做判分
- 不持久存储敏感答题图

### 4.2 grading-api

职责：

- 接收题图与上下文
- 通过 OCR provider 获得文本
- 进行数字、单位、关键词归一化
- 规则优先判分
- 规则未命中时走 LLM 兜底
- 统一输出 `score/confidence/reason`
- 记录 trace 与审计日志

### 4.3 shared-schema

职责：

- 定义浏览器端与服务端共享的数据结构
- 为后续请求/响应校验提供统一类型

### 4.4 platform-adapters

职责：

- 隔离云痕平台 DOM 选择器与操作逻辑
- 未来支持新平台时，不改主流程，只新增 adapter

### 4.5 scoring-rules

职责：

- 数值归一化
- 单位归一化
- 固定关键词匹配
- 同义词等价映射
- 物理填空题局部规则判分

## 5. 评分策略

评分顺序：

1. OCR 获取原始答案文本
2. 文本清洗与归一化
3. 规则精确匹配
4. 同义词/等价表达匹配
5. LLM 兜底判断
6. 输出 score/confidence/reason

物理填空题第一阶段支持：

- 数值题
- 数值 + 单位题
- 实验现象关键词题
- 器材名称题

## 6. 风险门控

默认门控策略：

- `confidence >= 0.92`：允许自动点击并提交
- `0.80 <= confidence < 0.92`：暂停，等待人工处理
- `< 0.80`：强制停止，不允许提交

后续可以按题型分别配置阈值。

## 7. API 设计

### 7.1 POST /grade

请求：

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
    "gradeLevel": "junior"
  }
}
```

响应：

```json
{
  "score": 2,
  "confidence": 0.94,
  "reason": "学生答案与标准答案语义一致",
  "normalizedAnswer": "电流变大",
  "decisionType": "rule",
  "traceId": "gd_xxx"
}
```

### 7.2 GET /health

用于浏览器端快速探活。

## 8. 审计日志

每次请求至少记录：

- traceId
- request time
- platform
- questionId
- OCR 结果
- normalizedAnswer
- score
- confidence
- decisionType
- submit result

第一版日志可先落本地 SQLite 或轻量 Postgres。

## 9. 技术选型

### 用户侧

- `Tampermonkey`
- TypeScript

### 云端

- Node.js
- Fastify
- TypeScript

### OCR

- 第一期优先接网络 OCR API
- 后续如有需要再加自托管 OCR

### LLM

- OpenAI-compatible provider adapter

### 存储

- SQLite 起步
- 后续可升级 Postgres

## 10. 实施顺序

阶段 1：

- browser-agent 打通页面抓图与固定分数提交流程

阶段 2：

- grading-api 打通 `OCR -> 规则 -> 返回分数`

阶段 3：

- 加入 LLM fallback 与 confidence gate

阶段 4：

- 加入日志、失败回放、配置化规则

## 10.1 当前评分流水线状态

当前第一版真实评分流水线已经实现到：

1. `questionId + rubricId` 查题目配置库
2. OCR 层支持：
   - `context.debugAnswerText`
   - mock SVG 文本抽取
3. 规则层支持：
   - 标准答案匹配
   - 可接受答案匹配

当前还未接入：

- 真正的网络 OCR provider
- LLM fallback
- 审计日志持久化

## 11. 当前代码骨架范围

本次只创建：

- monorepo 目录结构
- 正式技术方案文档
- browser-agent 首批入口文件
- grading-api 首批入口文件
- shared-schema / platform-adapters / scoring-rules 占位模块

不包含：

- 完整运行脚本
- 真实 OCR provider 接入
- 真实云痕 DOM 选择器
- 完整自动提交逻辑
