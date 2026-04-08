import Fastify from "fastify";
import { healthRoute } from "./routes/health";
import { gradeRoute } from "./routes/grade";
import { mockBrowserAgentRoute, mockPageRoute } from "./routes/mock";

export function buildServer() {
  const app = Fastify();

  app.get("/health", async () => healthRoute());
  app.get("/mock", async (request, reply) => mockPageRoute(request, reply));
  app.get("/mock/browser-agent.user.js", async (request, reply) =>
    mockBrowserAgentRoute(request, reply),
  );
  app.post("/grade", async (request) => {
    return gradeRoute(request.body);
  });

  return app;
}
