import { describe, expect, it } from "vitest";
import { buildServer } from "../../apps/grading-api/src/app";

describe("grading-api", () => {
  it("returns a preparation mode mock grade", async () => {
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
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      score: 2,
      confidence: 0.99,
      decisionType: "fallback",
    });

    await app.close();
  });
});
