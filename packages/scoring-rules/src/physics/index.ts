export function normalizePhysicsAnswer(raw: string): string {
  return raw
    .normalize("NFKC")
    .trim()
    .replace(/[，。；：、,.]/g, "")
    .replace(/\s+/g, "")
    .replace(/伏/g, "V")
    .toUpperCase();
}

export function evaluatePhysicsFillBlank(raw: string): {
  normalizedAnswer: string;
  matched: boolean;
} {
  const normalizedAnswer = normalizePhysicsAnswer(raw);
  return {
    normalizedAnswer,
    matched: false,
  };
}

export interface PhysicsFillBlankEvaluationInput {
  answerCandidates: string[];
  standardAnswer: string;
  acceptedAnswers: string[];
  maxScore: number;
}

export interface PhysicsFillBlankEvaluationResult {
  normalizedAnswer: string;
  matched: boolean;
  score: number;
  confidence: number;
  reason: string;
}

export function scorePhysicsFillBlank(
  input: PhysicsFillBlankEvaluationInput,
): PhysicsFillBlankEvaluationResult {
  const normalizedAcceptedAnswers = [input.standardAnswer, ...input.acceptedAnswers].map((answer) =>
    normalizePhysicsAnswer(answer),
  );
  const normalizedCandidates = input.answerCandidates
    .map((candidate) => normalizePhysicsAnswer(candidate))
    .filter(Boolean);
  const normalizedAnswer = normalizedCandidates[0] ?? "";

  for (const candidate of normalizedCandidates) {
    if (normalizedAcceptedAnswers.includes(candidate)) {
      return {
        normalizedAnswer: candidate,
        matched: true,
        score: input.maxScore,
        confidence: 0.96,
        reason: "学生答案与标准答案匹配",
      };
    }
  }

  return {
    normalizedAnswer,
    matched: false,
    score: 0,
    confidence: normalizedCandidates.length > 0 ? 0.92 : 0.35,
    reason: normalizedCandidates.length > 0 ? "学生答案与标准答案不匹配" : "未识别到有效答案文本",
  };
}
