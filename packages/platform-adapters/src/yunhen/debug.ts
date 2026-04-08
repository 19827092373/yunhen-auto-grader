import type { AdapterDebugState } from "../base";
import { extractMaxScore, extractQuestionId, extractScoreValue } from "./parsers";
import type { YunhenSelectorConfig } from "./selectors";

export function queryFirst(selectors: string[], root: ParentNode = document): HTMLElement | null {
  for (const selector of selectors) {
    const element = root.querySelector<HTMLElement>(selector);
    if (element) {
      return element;
    }
  }

  return null;
}

export function queryAll(selectors: string[], root: ParentNode = document): HTMLElement[] {
  const elements: HTMLElement[] = [];

  for (const selector of selectors) {
    const matched = root.querySelectorAll<HTMLElement>(selector);
    for (const element of matched) {
      if (!elements.includes(element)) {
        elements.push(element);
      }
    }
  }

  return elements;
}

export function isVisible(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);

  return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
}

export function getVisibleText(elements: HTMLElement[]): string[] {
  return elements
    .filter(isVisible)
    .map((element) => element.textContent?.trim() ?? "")
    .filter(Boolean);
}

export function dispatchRobustClick(element: HTMLElement): void {
  element.scrollIntoView({
    block: "center",
    inline: "nearest",
  });

  try {
    element.click();
    return;
  } catch {
    // Fall through to explicit event sequence.
  }

  for (const type of ["mouseover", "mousedown", "mouseup", "click"]) {
    element.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        view: window,
      }),
    );
  }
}

export async function waitForDomStable({
  quietMs = 300,
  timeoutMs = 5000,
}: {
  quietMs?: number;
  timeoutMs?: number;
} = {}): Promise<void> {
  await new Promise<void>((resolve) => {
    if (!document.body) {
      window.setTimeout(resolve, timeoutMs);
      return;
    }

    let quietTimer = 0;
    let timeoutTimer = 0;

    const done = () => {
      window.clearTimeout(quietTimer);
      window.clearTimeout(timeoutTimer);
      observer.disconnect();
      resolve();
    };

    const scheduleQuiet = () => {
      window.clearTimeout(quietTimer);
      quietTimer = window.setTimeout(done, quietMs);
    };

    const observer = new MutationObserver(scheduleQuiet);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });

    scheduleQuiet();
    timeoutTimer = window.setTimeout(done, timeoutMs);
  });
}

export function getSelectorHits(config: YunhenSelectorConfig): Record<string, number> {
  return {
    questionContainers: queryAll(config.questionContainers).length,
    answerImages: queryAll(config.answerImages).length,
    questionMetadata: queryAll(config.questionMetadata).length,
    scoreButtons: queryAll(config.scoreButtons).length,
    submitButtons: queryAll(config.submitButtons).length,
    nextButtons: queryAll(config.nextButtons).length,
    loadingMasks: queryAll(config.loadingMasks).length,
  };
}

export function isPageBusy(config: YunhenSelectorConfig): boolean {
  return queryAll(config.loadingMasks).some((element) => {
    if (!isVisible(element)) {
      return false;
    }

    const text = element.textContent?.trim() ?? "";
    return !text || !text.includes("加载完成");
  });
}

export async function waitForPageReady(
  config: YunhenSelectorConfig,
  timeoutMs = 6000,
): Promise<void> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (!isPageBusy(config)) {
      await waitForDomStable({
        quietMs: 250,
        timeoutMs: 800,
      });

      if (!isPageBusy(config)) {
        return;
      }
    }

    await new Promise((resolve) => window.setTimeout(resolve, 200));
  }

  throw new Error("Page did not become ready before timeout");
}

export function buildDebugState(config: YunhenSelectorConfig): AdapterDebugState {
  const questionContainer = queryFirst(config.questionContainers);
  const metadataElement = queryFirst(config.questionMetadata);
  const scoreTexts = getVisibleText(queryAll(config.scoreButtons));
  const metaTexts = getVisibleText(queryAll(config.questionMetadata));
  const candidates = [
    metadataElement?.textContent ?? "",
    questionContainer?.textContent ?? "",
    document.title,
  ];

  let questionId: string | null = null;
  for (const candidate of candidates) {
    questionId = extractQuestionId(candidate);
    if (questionId) {
      break;
    }
  }

  const notes: string[] = [];
  if (!questionContainer) {
    notes.push("questionContainer missing");
  }
  if (queryAll(config.answerImages).length === 0) {
    notes.push("answerImage missing");
  }
  if (scoreTexts.length === 0) {
    notes.push("scoreButtons missing");
  }

  return {
    url: window.location.href,
    title: document.title,
    ready: !isPageBusy(config),
    questionId,
    maxScore: extractMaxScore([...scoreTexts, ...metaTexts]),
    scoreButtonTexts: scoreTexts.map((text) => text || String(extractScoreValue(text) ?? text)),
    selectorHits: getSelectorHits(config),
    notes,
  };
}
