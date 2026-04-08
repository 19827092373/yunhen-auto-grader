export interface MockQuestionDefinition {
  id: string;
  rubricId: string;
  title: string;
  prompt: string;
  answerText: string;
  acceptedAnswers: string[];
  maxScore: number;
}

export function createMockAnswerSvg(questionId: string, answerText: string): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="880" height="240" viewBox="0 0 880 240">
      <rect width="880" height="240" fill="#f8fafc" rx="18" />
      <rect x="24" y="24" width="832" height="192" fill="#ffffff" stroke="#cbd5e1" rx="14" />
      <text x="44" y="74" font-size="22" fill="#0f172a" font-family="PingFang SC, Arial">模拟答题卡 · ${questionId}</text>
      <text x="44" y="138" font-size="34" fill="#1d4ed8" font-family="KaiTi, STKaiti, serif">${answerText}</text>
      <text x="44" y="188" font-size="18" fill="#475569" font-family="PingFang SC, Arial">本图片用于本地联调 OCR / 抓图流程</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getMockQuestions(): Array<MockQuestionDefinition & { image: string }> {
  const questions: MockQuestionDefinition[] = [
    {
      id: "Q1",
      rubricId: "physics_fill_blank_v1",
      title: "物理实验填空题 1",
      prompt: "闭合开关后，观察电流表示数变化，填写实验结论。",
      answerText: "电流变大",
      acceptedAnswers: ["电流变大", "电流增大"],
      maxScore: 2,
    },
    {
      id: "Q2",
      rubricId: "physics_fill_blank_v1",
      title: "物理实验填空题 2",
      prompt: "调节滑动变阻器后，小灯泡亮度如何变化？",
      answerText: "亮度增大",
      acceptedAnswers: ["亮度增大", "更亮", "亮度变大"],
      maxScore: 2,
    },
    {
      id: "Q3",
      rubricId: "physics_fill_blank_v1",
      title: "物理实验填空题 3",
      prompt: "根据实验现象填写电压表读数单位。",
      answerText: "2V",
      acceptedAnswers: ["2V", "２V", "2伏"],
      maxScore: 1,
    },
  ];

  return questions.map((question) => ({
    ...question,
    image: createMockAnswerSvg(question.id, question.answerText),
  }));
}
