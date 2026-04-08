import type { PlatformAdapter } from "../base";
import {
  buildDebugState,
  dispatchRobustClick,
  getVisibleText,
  isVisible,
  queryAll,
  queryFirst,
  waitForDomStable,
  waitForPageReady,
} from "./debug";
import { extractMaxScore, extractQuestionId, extractScoreValue } from "./parsers";
import { yunhenSelectors } from "./selectors";

function createDebugSummary(): string {
  return JSON.stringify(buildDebugState(yunhenSelectors));
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to convert blob to data URL"));
    reader.readAsDataURL(blob);
  });
}

async function imageElementToBase64(image: HTMLImageElement): Promise<string> {
  const source = image.currentSrc || image.src;
  if (!source) {
    throw new Error("Answer image source is empty");
  }

  if (source.startsWith("data:image/")) {
    return source;
  }

  const response = await fetch(source, {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch answer image: ${response.status}`);
  }

  const blob = await response.blob();
  return blobToDataUrl(blob);
}

function inferQuestionId(container: HTMLElement | null): string {
  const metadataElement = queryFirst(yunhenSelectors.questionMetadata);
  const candidates = [
    metadataElement?.textContent ?? "",
    container?.textContent ?? "",
    document.title,
    window.location.search,
  ];

  for (const candidate of candidates) {
    const extracted = extractQuestionId(candidate);
    if (extracted) {
      return extracted;
    }
  }

  return "unknown-question";
}

function inferMaxScore(): number {
  const scoreTexts = getVisibleText(queryAll(yunhenSelectors.scoreButtons));
  const metadataTexts = getVisibleText(queryAll(yunhenSelectors.questionMetadata));

  return extractMaxScore([...scoreTexts, ...metadataTexts]) ?? 0;
}

function findScoreButton(score: number): HTMLElement | null {
  const scoreButtons = queryAll(yunhenSelectors.scoreButtons).filter(isVisible);

  for (const button of scoreButtons) {
    const datasetScore = button.dataset.score ? Number(button.dataset.score) : null;
    if (datasetScore === score) {
      return button;
    }

    const extractedScore = extractScoreValue(button.textContent ?? "");
    if (extractedScore === score) {
      return button;
    }
  }

  return null;
}

export function getYunhenAdapter(): PlatformAdapter {
  return {
    match() {
      return (
        window.location.hostname.includes("yunhen") ||
        document.body.dataset.yunhenMock === "true" ||
        document.body.textContent?.includes("云痕") === true
      );
    },
    async waitForReady(timeoutMs = 6000) {
      await waitForPageReady(yunhenSelectors, timeoutMs);
    },
    async getCurrentQuestion() {
      await waitForPageReady(yunhenSelectors);

      const questionContainer = queryFirst(yunhenSelectors.questionContainers);
      const answerImage = queryFirst(yunhenSelectors.answerImages) as HTMLImageElement | null;

      if (!questionContainer) {
        throw new Error(`Question container not found. ${createDebugSummary()}`);
      }

      if (!answerImage) {
        throw new Error(`Answer image not found. ${createDebugSummary()}`);
      }

      return {
        questionId: inferQuestionId(questionContainer),
        maxScore: inferMaxScore(),
        imageBase64: await imageElementToBase64(answerImage),
      };
    },
    async getDebugState() {
      return buildDebugState(yunhenSelectors);
    },
    async applyScore(score: number) {
      await waitForPageReady(yunhenSelectors, 4000);

      const button = findScoreButton(score);
      if (!button) {
        return {
          ok: false,
          message: `Score button ${score} not found. ${createDebugSummary()}`,
        };
      }

      dispatchRobustClick(button);
      await waitForDomStable({
        quietMs: 200,
        timeoutMs: 800,
      });

      return {
        ok: true,
        message: `score ${score} applied`,
      };
    },
    async submit() {
      await waitForPageReady(yunhenSelectors, 4000);

      const button = queryFirst(yunhenSelectors.submitButtons);
      if (!button) {
        throw new Error(`Submit button not found. ${createDebugSummary()}`);
      }

      dispatchRobustClick(button);
      return;
    },
    async next() {
      await waitForPageReady(yunhenSelectors, 4000);

      const button = queryFirst(yunhenSelectors.nextButtons);
      if (!button) {
        throw new Error(`Next button not found. ${createDebugSummary()}`);
      }

      dispatchRobustClick(button);
      return;
    },
  };
}
