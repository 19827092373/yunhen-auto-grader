export interface YunhenSelectorConfig {
  questionContainers: string[];
  answerImages: string[];
  questionMetadata: string[];
  scoreButtons: string[];
  submitButtons: string[];
  nextButtons: string[];
  loadingMasks: string[];
}

export const yunhenSelectors: YunhenSelectorConfig = {
  questionContainers: [
    ".question-content",
    ".answer-content",
    ".marking-question",
    ".paper-question",
    ".question-wrap",
    "[data-role='question-container']",
  ],
  answerImages: [
    ".question-content img",
    ".answer-content img",
    ".answer-area img",
    ".student-answer img",
    ".paper-answer img",
    "[data-role='answer-image']",
  ],
  questionMetadata: [
    ".question-title",
    ".question-header",
    ".question-info",
    ".title",
    "[data-role='question-meta']",
  ],
  scoreButtons: [
    ".score-btn",
    ".score-button",
    ".score-item",
    ".mark-score button",
    ".mark-score .btn",
    "[data-role='score-button']",
    "[data-score]",
    "button",
  ],
  submitButtons: [
    ".submit-btn",
    ".submit-button",
    ".mark-submit",
    "[data-role='submit-button']",
  ],
  nextButtons: [
    ".next-btn",
    ".next-button",
    ".mark-next",
    "[data-role='next-button']",
  ],
  loadingMasks: [
    ".loading-mask",
    ".marking-loading",
    ".el-loading-mask",
    "[data-role='loading-mask']",
  ],
};
