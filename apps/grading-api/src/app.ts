import Fastify from "fastify";
import { healthRoute } from "./routes/health";
import { gradeRoute } from "./routes/grade";

export function buildServer() {
  const app = Fastify();

  app.get("/health", async () => healthRoute());
  app.post("/grade", async (request) => {
    return gradeRoute(request.body);
  });

  return app;
}
