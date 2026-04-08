import { describe, expect, it } from "vitest";
import { buildServer } from "../../apps/grading-api/src/app";
import { getMockQuestions } from "../../apps/grading-api/src/rubrics/mockQuestions";

describe("grading-api", () => {
  it("returns a rule-scored full score for a configured mock question", async () => {
    const app = buildServer();
    const question = getMockQuestions()[0];

    const response = await app.inject({
      method: "POST",
      url: "/grade",
      payload: {
        platform: "yunhen",
        subject: "physics",
        questionType: "fill_blank",
        questionId: question.id,
        maxScore: 2,
        imageBase64: question.image,
        rubricId: question.rubricId,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      score: 2,
      decisionType: "rule",
      normalizedAnswer: "电流变大".normalize("NFKC").toUpperCase().replace(/\s+/g, ""),
    });

    await app.close();
  });

  it("returns zero score when OCR text does not match rubric answers", async () => {
    const app = buildServer();

    const response = await app.inject({
      method: "POST",
      url: "/grade",
      payload: {
        platform: "yunhen",
        subject: "physics",
        questionType: "fill_blank",
        questionId: "Q1",
        maxScore: 2,
        imageBase64: "data:image/png;base64,abc",
        rubricId: "physics_fill_blank_v1",
        context: {
          debugAnswerText: "电流不变",
        },
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      score: 0,
      decisionType: "fallback",
    });

    await app.close();
  });
});
