export interface CurrentQuestionPayload {
  questionId: string;
  maxScore: number;
  imageBase64: string;
  studentId?: string;
}

export interface ApplyScoreResult {
  ok: boolean;
  message?: string;
}

export interface AdapterDebugState {
  url: string;
  title: string;
  ready: boolean;
  questionId: string | null;
  maxScore: number | null;
  scoreButtonTexts: string[];
  selectorHits: Record<string, number>;
  notes: string[];
}

export interface PlatformAdapter {
  match(): boolean;
  waitForReady?(timeoutMs?: number): Promise<void>;
  getCurrentQuestion(): Promise<CurrentQuestionPayload>;
  getDebugState?(): Promise<AdapterDebugState>;
  applyScore(score: number): Promise<ApplyScoreResult>;
  submit(): Promise<void>;
  next(): Promise<void>;
}
