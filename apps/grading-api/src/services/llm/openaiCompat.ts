import OpenAI from "openai";
import type { LlmProvider, LlmVisualResult, LlmSemanticResult } from "./types";

function parseJsonFromResponse(text: string): unknown {
  // Try direct parse first, then extract from markdown code block
  try {
    return JSON.parse(text.trim());
  } catch {
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match?.[1]) {
      return JSON.parse(match[1].trim());
    }
    throw new Error(`Could not parse JSON from LLM response: ${text.slice(0, 200)}`);
  }
}

export class OpenAiCompatProvider implements LlmProvider {
  private client: OpenAI;
  private model: string;

  constructor(opts: { apiKey: string; baseURL: string; model: string }) {
    this.client = new OpenAI({ apiKey: opts.apiKey, baseURL: opts.baseURL });
    this.model = opts.model;
  }

  async recognizeFromImage(imageBase64: string, subject: string): Promise<LlmVisualResult> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: imageBase64 } },
            {
              type: "text",
              text: `这是一道${subject}填空题的学生答题图片。请只输出图片中学生写的答案文字，不要解释，不要标点，直接输出答案内容。如果无法识别，输出空字符串。`,
            },
          ],
        },
      ],
      max_tokens: 200,
    });

    const recognizedText = response.choices[0]?.message.content?.trim() ?? "";
    return { recognizedText, confidence: recognizedText ? 0.80 : 0.20 };
  }

  async judgeSemanticEquivalence(
    studentAnswer: string,
    standardAnswer: string,
    context: { subject: string; questionType: string },
  ): Promise<LlmSemanticResult> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: "user",
          content: `你是一个${context.subject}答题评分助手。

标准答案：「${standardAnswer}」
学生答案：「${studentAnswer}」
题型：${context.questionType}

请判断学生答案是否与标准答案等价。只返回以下格式的JSON（不要其他文字）：
{"equivalent": true或false, "partialCredit": true或false, "confidence": 0到1的数字, "reason": "一句话说明"}`,
        },
      ],
      max_tokens: 200,
    });

    const raw = response.choices[0]?.message.content ?? "";
    const parsed = parseJsonFromResponse(raw) as {
      equivalent: boolean;
      partialCredit: boolean;
      confidence: number;
      reason: string;
    };

    return {
      equivalent: Boolean(parsed.equivalent),
      partialCredit: Boolean(parsed.partialCredit),
      confidence: Math.min(1, Math.max(0, Number(parsed.confidence) || 0.5)),
      reason: String(parsed.reason ?? ""),
    };
  }
}
