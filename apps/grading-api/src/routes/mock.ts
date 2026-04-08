import type { FastifyReply, FastifyRequest } from "fastify";
import { browserAgentBundleExists, readBrowserAgentBundle } from "../mock/browserAgentAsset";
import { renderMockPage } from "../mock/page";

export async function mockPageRoute(_request: FastifyRequest, reply: FastifyReply) {
  const shouldInjectBrowserAgent = await browserAgentBundleExists();

  reply.type("text/html; charset=utf-8");
  return renderMockPage({
    shouldInjectBrowserAgent,
  });
}

export async function mockBrowserAgentRoute(_request: FastifyRequest, reply: FastifyReply) {
  const exists = await browserAgentBundleExists();
  if (!exists) {
    reply.code(404).type("text/plain; charset=utf-8");
    return "browser-agent bundle not found. Run: pnpm --filter browser-agent build";
  }

  reply.type("application/javascript; charset=utf-8");
  return readBrowserAgentBundle();
}
