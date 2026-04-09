import Fastify from "fastify";
import { loadEnvConfig } from "./config/env";
import { resolveProvider } from "./services/llm/index";
import type { LlmProvider } from "./services/llm/index";
import { healthRoute } from "./routes/health";
import { gradeRoute } from "./routes/grade";
import { mockBrowserAgentRoute, mockPageRoute } from "./routes/mock";

function isZodError(err: unknown): err is { issues: Array<{ path: (string | number)[]; message: string }> } {
  return (
    typeof err === "object" &&
    err !== null &&
    "issues" in err &&
    Array.isArray((err as { issues: unknown }).issues)
  );
}

export function buildServer(options?: { llmProvider?: LlmProvider }) {
  const config = loadEnvConfig();
  const llmProvider = options?.llmProvider ?? resolveProvider(config);
  const app = Fastify();

  app.setErrorHandler((error, _request, reply) => {
    if (isZodError(error)) {
      return reply.status(400).send({
        error: "validation_error",
        issues: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    app.log.error(error);
    return reply.status(500).send({ error: "internal_error" });
  });

  app.get("/health", async () => healthRoute());
  app.get("/mock", async (request, reply) => mockPageRoute(request, reply));
  app.get("/mock/browser-agent.user.js", async (request, reply) =>
    mockBrowserAgentRoute(request, reply),
  );
  app.post("/grade", async (request) => {
    return gradeRoute(request.body, llmProvider);
  });

  return app;
}
