import { getYunhenAdapter } from "@yunhen/platform-adapters";
import type { GradeRequest } from "@yunhen/shared-schema";
import { CONFIDENCE_THRESHOLDS } from "@yunhen/shared-schema";
import { requestGrade } from "./api";
import { installDebugBridge } from "./debug";
import { createPanel } from "./panel";
import { createRuntimeState } from "./state";
import type { BrowserAgentConfig } from "./types";

function resolveConfig(): BrowserAgentConfig {
  return {
    apiBaseUrl: window.__yunhenConfig?.apiBaseUrl ?? "http://127.0.0.1:8787",
    autoSubmit: window.__yunhenConfig?.autoSubmit ?? false,
  };
}

async function main(): Promise<void> {
  const config = resolveConfig();
  const panel = createPanel();

  try {
    const adapter = getYunhenAdapter();
    if (!adapter.match()) {
      return;
    }

    const state = createRuntimeState();
    installDebugBridge(adapter, panel);

    panel.setStatus("adapter matched");
    state.setPhase("matched");

    await adapter.waitForReady?.(6000);

    const currentQuestion = await adapter.getCurrentQuestion();
    state.setPhase("captured");
    panel.setStatus(
      `question ${currentQuestion.questionId} captured\nmaxScore=${currentQuestion.maxScore}`,
    );

    const requestPayload: GradeRequest = {
      platform: "yunhen",
      subject: "physics",
      questionType: "fill_blank",
      questionId: currentQuestion.questionId,
      maxScore: currentQuestion.maxScore,
      imageBase64: currentQuestion.imageBase64,
      rubricId: "physics_fill_blank_v1",
      context: {
        source: "browser-agent",
      },
    };

    const result = await requestGrade(requestPayload, config.apiBaseUrl);
    panel.setStatus(`score=${result.score}\nconfidence=${result.confidence}`);

    if (result.needsHumanReview) {
      panel.setStatus(
        `⚠️ 需要人工审核\nscore=${result.score}\nreason=${result.reason}`,
      );
      state.setPhase("score-applied");
      await adapter.applyScore(result.score);
      return;
    }

    const applyResult = await adapter.applyScore(result.score);
    state.setPhase(applyResult.ok ? "score-applied" : "score-failed");

    if (!applyResult.ok) {
      panel.setStatus(applyResult.message ?? "failed to apply score");
      return;
    }

    if (config.autoSubmit && result.confidence >= CONFIDENCE_THRESHOLDS.AUTO_SUBMIT) {
      await adapter.submit();
      await adapter.next();
      state.setPhase("submitted");
      panel.setStatus("score submitted");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    panel.setStatus(`failed\n${message}`);
    console.error("[browser-agent] fatal", error);
  }
}

void main();
