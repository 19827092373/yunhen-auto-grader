import type { AdapterDebugState, PlatformAdapter } from "@yunhen/platform-adapters";
import type { RuntimePanel } from "./panel";

declare global {
  interface Window {
    __yunhenAutoGraderDebug?: {
      getState(): Promise<AdapterDebugState | null>;
      waitForReady(timeoutMs?: number): Promise<void>;
      captureQuestion(): ReturnType<PlatformAdapter["getCurrentQuestion"]>;
    };
  }
}

export function installDebugBridge(adapter: PlatformAdapter, panel: RuntimePanel): void {
  window.__yunhenAutoGraderDebug = {
    async getState() {
      if (!adapter.getDebugState) {
        return null;
      }

      const state = await adapter.getDebugState();
      console.log("[browser-agent] debug state", state);
      return state;
    },
    async waitForReady(timeoutMs = 6000) {
      if (!adapter.waitForReady) {
        throw new Error("Adapter does not expose waitForReady");
      }

      await adapter.waitForReady(timeoutMs);
      panel.setStatus(`debug bridge\npage ready in ${timeoutMs}ms window`);
    },
    captureQuestion() {
      return adapter.getCurrentQuestion();
    },
  };
}
