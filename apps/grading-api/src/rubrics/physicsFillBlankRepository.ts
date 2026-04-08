import { getMockQuestions } from "./mockQuestions";

export interface PhysicsFillBlankRubric {
  questionId: string;
  rubricId: string;
  prompt: string;
  standardAnswer: string;
  acceptedAnswers: string[];
  maxScore: number;
}

const physicsFillBlankRubrics: PhysicsFillBlankRubric[] = getMockQuestions().map((question) => ({
  questionId: question.id,
  rubricId: question.rubricId,
  prompt: question.prompt,
  standardAnswer: question.answerText,
  acceptedAnswers: question.acceptedAnswers,
  maxScore: question.maxScore,
}));

export function getPhysicsFillBlankRubric({
  questionId,
  rubricId,
}: {
  questionId: string;
  rubricId: string;
}): PhysicsFillBlankRubric | null {
  return (
    physicsFillBlankRubrics.find(
      (rubric) => rubric.questionId === questionId && rubric.rubricId === rubricId,
    ) ?? null
  );
}
