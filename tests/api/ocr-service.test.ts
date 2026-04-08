import { describe, expect, it } from "vitest";
import { getMockQuestions } from "../../apps/grading-api/src/rubrics/mockQuestions";
import { recognizeTextFromImage } from "../../apps/grading-api/src/services/ocrService";

describe("ocr service", () => {
  it("extracts text segments from mock svg images", async () => {
    const question = getMockQuestions()[0];

    const result = await recognizeTextFromImage(question.image);

    expect(result.provider).toBe("svg");
    expect(result.segments.some((segment) => segment.includes(question.answerText))).toBe(true);
  });

  it("prefers debugAnswerText when provided", async () => {
    const result = await recognizeTextFromImage("data:image/png;base64,abc", {
      debugAnswerText: "亮度增大",
    });

    expect(result.provider).toBe("debug");
    expect(result.rawText).toBe("亮度增大");
  });
});
