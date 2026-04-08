import { getYunhenAdapter } from "@yunhen/platform-adapters";
import type { GradeRequest } from "@yunhen/shared-schema";
import { requestGrade } from "./api";
import { installDebugBridge } from "./debug";
import { createPanel } from "./panel";
import { createRuntimeState } from "./state";

async function main(): Promise<void> {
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

    const result = await requestGrade(requestPayload);
    panel.setStatus(`score=${result.score}\nconfidence=${result.confidence}`);

    const applyResult = await adapter.applyScore(result.score);
    state.setPhase(applyResult.ok ? "score-applied" : "score-failed");

    if (!applyResult.ok) {
      panel.setStatus(applyResult.message ?? "failed to apply score");
      return;
    }

    const AUTO_SUBMIT = document.body.dataset.yunhenAutoSubmit === "true";
    if (AUTO_SUBMIT && result.confidence >= 0.92) {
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
