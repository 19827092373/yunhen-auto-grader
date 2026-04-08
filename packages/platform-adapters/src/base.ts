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

export interface PlatformAdapter {
  match(): boolean;
  getCurrentQuestion(): Promise<CurrentQuestionPayload>;
  applyScore(score: number): Promise<ApplyScoreResult>;
  submit(): Promise<void>;
  next(): Promise<void>;
}
