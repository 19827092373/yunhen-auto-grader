import { getYunhenAdapter } from "@yunhen/platform-adapters";
import type { GradeRequest } from "@yunhen/shared-schema";
import { requestGrade } from "./api";
import { createPanel } from "./panel";
import { createRuntimeState } from "./state";

async function main(): Promise<void> {
  const adapter = getYunhenAdapter();
  if (!adapter.match()) {
    return;
  }

  const state = createRuntimeState();
  const panel = createPanel();

  panel.setStatus("adapter matched");
  state.setPhase("matched");

  const currentQuestion = await adapter.getCurrentQuestion();
  panel.setStatus(`question ${currentQuestion.questionId} captured`);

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
  panel.setStatus(`score ${result.score}, confidence ${result.confidence}`);

  const applyResult = await adapter.applyScore(result.score);
  state.setPhase(applyResult.ok ? "score-applied" : "score-failed");

  if (!applyResult.ok) {
    panel.setStatus(applyResult.message ?? "failed to apply score");
    return;
  }

  const AUTO_SUBMIT = false;
  if (AUTO_SUBMIT && result.confidence >= 0.92) {
    await adapter.submit();
    await adapter.next();
    state.setPhase("submitted");
    panel.setStatus("score submitted");
  }
}

void main();
