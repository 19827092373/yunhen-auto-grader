export function normalizePhysicsAnswer(raw: string): string {
  return raw.trim().replace(/\s+/g, "");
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
