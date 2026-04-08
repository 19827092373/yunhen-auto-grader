const QUESTION_ID_PATTERNS = [
  /(?:题号|题目)\s*[:：]?\s*([A-Za-z]?\d{1,3})/i,
  /\b([A-Za-z]?\d{1,3})\b/,
];

const SCORE_PATTERNS = [
  /(\d+(?:\.\d+)?)\s*分/,
  /满分\s*[:：]?\s*(\d+(?:\.\d+)?)/,
  /^(\d+(?:\.\d+)?)$/,
];

export function extractQuestionId(text: string): string | null {
  const normalized = text.trim();
  if (!normalized) {
    return null;
  }

  for (const pattern of QUESTION_ID_PATTERNS) {
    const matched = normalized.match(pattern);
    if (matched?.[1]) {
      return matched[1];
    }
  }

  return null;
}

export function extractScoreValue(text: string): number | null {
  const normalized = text.trim();
  if (!normalized) {
    return null;
  }

  for (const pattern of SCORE_PATTERNS) {
    const matched = normalized.match(pattern);
    if (matched?.[1]) {
      return Number(matched[1]);
    }
  }

  return null;
}

export function extractMaxScore(candidates: string[]): number | null {
  const parsedScores = candidates
    .map((candidate) => extractScoreValue(candidate))
    .filter((value): value is number => value !== null);

  if (parsedScores.length === 0) {
    return null;
  }

  return Math.max(...parsedScores);
}
