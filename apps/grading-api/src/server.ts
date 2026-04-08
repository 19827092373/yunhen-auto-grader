import { buildServer } from "./app";
import { loadEnvConfig } from "./config/env";

async function main(): Promise<void> {
  const config = loadEnvConfig();
  const app = buildServer();

  await app.listen({
    port: config.port,
    host: config.host,
  });
}

void main();
