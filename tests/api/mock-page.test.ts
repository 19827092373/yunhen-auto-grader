import { describe, expect, it } from "vitest";
import { buildServer } from "../../apps/grading-api/src/app";

describe("mock page", () => {
  it("serves the integrated mock grading page", async () => {
    const app = buildServer();

    const response = await app.inject({
      method: "GET",
      url: "/mock",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("Mock 阅卷联调页");
    expect(response.body).toContain('data-yunhen-mock="true"');
    expect(response.body).toContain("/mock/browser-agent.user.js");

    await app.close();
  });
});
