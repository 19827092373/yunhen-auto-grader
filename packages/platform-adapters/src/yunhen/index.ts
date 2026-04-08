import type { PlatformAdapter } from "../base";
import { yunhenSelectors } from "./selectors";

export function getYunhenAdapter(): PlatformAdapter {
  return {
    match() {
      return window.location.hostname.includes("yunhen");
    },
    async getCurrentQuestion() {
      void yunhenSelectors;
      return {
        questionId: "mock-question",
        maxScore: 1,
        imageBase64: "",
      };
    },
    async applyScore(score: number) {
      console.log("[yunhen-adapter] applyScore", score);
      return { ok: true, message: "mock score applied" };
    },
    async submit() {
      console.log("[yunhen-adapter] submit");
      return;
    },
    async next() {
      console.log("[yunhen-adapter] next");
      return;
    },
  };
}
