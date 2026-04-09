import { GoogleGenerativeAI } from "@google/generative-ai";
import type { LlmProvider, LlmVisualResult, LlmSemanticResult } from "./types";

function parseJsonFromResponse(text: string): unknown {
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

function extractDataUrl(imageBase64: string): { mimeType: string; data: string } | null {
  const match = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1] ?? "image/png", data: match[2] ?? "" };
}

export class GeminiProvider implements LlmProvider {
  private genAI: GoogleGenerativeAI;
  private model: string;

  constructor(opts: { apiKey: string; model: string }) {
    this.genAI = new GoogleGenerativeAI(opts.apiKey);
    this.model = opts.model;
  }

  async recognizeFromImage(imageBase64: string, subject: string): Promise<LlmVisualResult> {
    const parsed = extractDataUrl(imageBase64);
    if (!parsed) {
      return { recognizedText: "", confidence: 0.1 };
    }

    const model = this.genAI.getGenerativeModel({ model: this.model });
    const result = await model.generateContent([
      {
        inlineData: { data: parsed.data, mimeType: parsed.mimeType },
      },
      `这是一道${subject}填空题的学生答题图片。请只输出图片中学生写的答案文字，不要解释，不要标点，直接输出答案内容。如果无法识别，输出空字符串。`,
    ]);

    const recognizedText = result.response.text().trim();
    return { recognizedText, confidence: recognizedText ? 0.85 : 0.20 };
  }

  async judgeSemanticEquivalence(
    studentAnswer: string,
    standardAnswer: string,
    context: { subject: string; questionType: string },
  ): Promise<LlmSemanticResult> {
    const model = this.genAI.getGenerativeModel({ model: this.model });
    const result = await model.generateContent(
      `你是一个${context.subject}答题评分助手。

标准答案：「${standardAnswer}」
学生答案：「${studentAnswer}」
题型：${context.questionType}

请判断学生答案是否与标准答案等价。只返回以下格式的JSON（不要其他文字）：
{"equivalent": true或false, "partialCredit": true或false, "confidence": 0到1的数字, "reason": "一句话说明"}`,
    );

    const raw = result.response.text();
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
