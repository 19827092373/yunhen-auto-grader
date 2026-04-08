import {
  gradeResponseSchema,
  type GradeRequest,
  type GradeResponse,
} from "@yunhen/shared-schema";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:8787";

export async function requestGrade(
  payload: GradeRequest,
  apiBaseUrl = DEFAULT_API_BASE_URL,
): Promise<GradeResponse> {
  const response = await fetch(`${apiBaseUrl}/grade`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`grade request failed: ${response.status}`);
  }

  return gradeResponseSchema.parse(await response.json());
}
