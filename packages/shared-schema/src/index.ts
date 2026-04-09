import { z } from "zod";

export const CONFIDENCE_THRESHOLDS = {
  AUTO_SUBMIT: 0.93,
  PAUSE: 0.80,
  STOP: 0.50,
} as const;

export const decisionTypeSchema = z.enum(["rule", "llm", "fallback"]);

export const gradeRequestSchema = z.object({
  platform: z.string().min(1),
  subject: z.string().min(1),
  questionType: z.enum(["fill_blank"]),
  questionId: z.string().min(1),
  maxScore: z.number().nonnegative(),
  imageBase64: z.string(),
  rubricId: z.string().min(1),
  context: z
    .object({
      gradeLevel: z.string().optional(),
      source: z.string().optional(),
      debugAnswerText: z.string().optional(),
    })
    .optional(),
});

export const gradeResponseSchema = z.object({
  score: z.number().nonnegative(),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(1),
  normalizedAnswer: z.string(),
  decisionType: decisionTypeSchema,
  traceId: z.string().min(1),
  needsHumanReview: z.boolean().default(false),
});

export type DecisionType = z.infer<typeof decisionTypeSchema>;
export type GradeRequest = z.infer<typeof gradeRequestSchema>;
export type GradeResponse = z.infer<typeof gradeResponseSchema>;
