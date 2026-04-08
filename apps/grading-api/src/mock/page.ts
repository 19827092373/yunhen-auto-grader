function createMockAnswerSvg(questionId: string, answerText: string): string {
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

export function renderMockPage({
  shouldInjectBrowserAgent,
}: {
  shouldInjectBrowserAgent: boolean;
}): string {
  const mockQuestions = [
    {
      id: "Q1",
      title: "物理实验填空题 1",
      prompt: "闭合开关后，观察电流表示数变化，填写实验结论。",
      answerText: "电流变大",
      maxScore: 2,
    },
    {
      id: "Q2",
      title: "物理实验填空题 2",
      prompt: "调节滑动变阻器后，小灯泡亮度如何变化？",
      answerText: "亮度增大",
      maxScore: 2,
    },
    {
      id: "Q3",
      title: "物理实验填空题 3",
      prompt: "根据实验现象填写电压表读数单位。",
      answerText: "2V",
      maxScore: 1,
    },
  ].map((question) => ({
    ...question,
    image: createMockAnswerSvg(question.id, question.answerText),
  }));

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Yunhen Auto Grader Mock Page</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #eef2ff;
        --card: #ffffff;
        --line: #cbd5e1;
        --text: #0f172a;
        --muted: #475569;
        --accent: #1d4ed8;
        --accent-soft: #dbeafe;
        --ok: #047857;
        --warn: #b45309;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        background:
          radial-gradient(circle at top right, rgba(59, 130, 246, 0.22), transparent 30%),
          linear-gradient(180deg, #f8fbff 0%, var(--bg) 100%);
        color: var(--text);
      }
      .mock-root {
        min-height: 100vh;
        padding: 32px 20px 48px;
      }
      .mock-shell {
        width: min(1120px, 100%);
        margin: 0 auto;
        display: grid;
        gap: 20px;
      }
      .mock-hero,
      .mock-board,
      .mock-log {
        background: rgba(255, 255, 255, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 24px;
        box-shadow: 0 20px 60px rgba(15, 23, 42, 0.08);
      }
      .mock-hero {
        padding: 24px 28px;
      }
      .mock-hero h1 {
        margin: 0 0 8px;
        font-size: 28px;
      }
      .mock-hero p {
        margin: 0;
        line-height: 1.65;
        color: var(--muted);
      }
      .mock-board {
        display: grid;
        grid-template-columns: minmax(0, 1.5fr) minmax(320px, 0.9fr);
        overflow: hidden;
      }
      .paper-pane {
        padding: 28px;
        border-right: 1px solid rgba(203, 213, 225, 0.65);
      }
      .control-pane {
        padding: 28px;
        background: linear-gradient(180deg, rgba(219, 234, 254, 0.55), rgba(255,255,255,0.85));
      }
      .question-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
      }
      .question-title {
        font-size: 24px;
        font-weight: 700;
      }
      .question-info {
        padding: 6px 10px;
        border-radius: 999px;
        background: var(--accent-soft);
        color: var(--accent);
        font-size: 14px;
        font-weight: 600;
      }
      .question-content {
        display: grid;
        gap: 14px;
      }
      .question-prompt {
        padding: 16px 18px;
        border-radius: 16px;
        background: #f8fafc;
        border: 1px solid var(--line);
        line-height: 1.7;
      }
      .answer-content img {
        width: 100%;
        border-radius: 18px;
        border: 1px solid var(--line);
        background: #fff;
      }
      .section-title {
        margin: 0 0 12px;
        font-size: 18px;
      }
      .mark-score {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 20px;
      }
      .score-btn,
      .submit-btn,
      .next-btn {
        appearance: none;
        border: 1px solid #bfdbfe;
        background: #fff;
        color: var(--accent);
        border-radius: 14px;
        padding: 14px 12px;
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 120ms ease, background 120ms ease, border-color 120ms ease;
      }
      .score-btn:hover,
      .submit-btn:hover,
      .next-btn:hover {
        transform: translateY(-1px);
      }
      .score-btn.is-selected {
        background: var(--accent);
        color: #fff;
        border-color: var(--accent);
      }
      .action-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 18px;
      }
      .submit-btn {
        background: #0f766e;
        border-color: #0f766e;
        color: #fff;
      }
      .next-btn {
        border-color: #94a3b8;
        color: #0f172a;
      }
      .status-card {
        padding: 14px 16px;
        border-radius: 16px;
        background: #fff;
        border: 1px solid var(--line);
        line-height: 1.65;
        color: var(--muted);
      }
      .status-card strong {
        color: var(--text);
      }
      .mock-log {
        padding: 20px 24px;
      }
      .mock-log pre {
        margin: 0;
        max-height: 240px;
        overflow: auto;
        white-space: pre-wrap;
        font: 13px/1.7 ui-monospace, SFMono-Regular, Menlo, monospace;
      }
      .loading-mask {
        position: fixed;
        inset: 0;
        display: none;
        place-items: center;
        background: rgba(15, 23, 42, 0.28);
        color: #fff;
        font-size: 18px;
        font-weight: 700;
        z-index: 2147483646;
      }
      .loading-mask.is-active {
        display: grid;
      }
      .hint-list {
        margin: 14px 0 0;
        padding-left: 18px;
        color: var(--muted);
        line-height: 1.7;
      }
      @media (max-width: 900px) {
        .mock-board {
          grid-template-columns: 1fr;
        }
        .paper-pane {
          border-right: 0;
          border-bottom: 1px solid rgba(203, 213, 225, 0.65);
        }
      }
    </style>
  </head>
  <body data-yunhen-mock="true" data-yunhen-auto-submit="true">
    <div class="loading-mask" id="loadingMask">模拟切题中...</div>
    <main class="mock-root">
      <div class="mock-shell">
        <section class="mock-hero">
          <h1>Yunhen Auto Grader Mock 阅卷联调页</h1>
          <p>
            这是给不熟悉代码的人准备的本地联调页。打开 <code>/mock</code> 后，页面会模拟题图、分数按钮、
            提交和下一份流程；如果 browser-agent 已构建，页面会自动加载并尝试完成完整链路。
          </p>
          <ul class="hint-list">
            <li>当前页面会自动注入 mock 数据，不需要真实云痕任务。</li>
            <li>如需查看页面调试状态，可在控制台执行 <code>window.__yunhenAutoGraderDebug.getState()</code>。</li>
            <li>如需录制动作或查看页面元素，可使用 <code>opencli operate</code> 与 <code>opencli record</code>。</li>
          </ul>
        </section>

        <section class="mock-board">
          <div class="paper-pane">
            <div class="question-header">
              <div class="question-title" id="questionTitle"></div>
              <div class="question-info" id="questionInfo"></div>
            </div>
            <div class="question-content">
              <div class="question-prompt" id="questionPrompt"></div>
              <div class="answer-content">
                <img id="answerImage" alt="学生答题图片" />
              </div>
            </div>
          </div>

          <aside class="control-pane">
            <h2 class="section-title">阅卷操作区</h2>
            <div class="mark-score" id="scoreButtons"></div>
            <div class="action-row">
              <button class="submit-btn" id="submitButton" type="button">提交本题</button>
              <button class="next-btn" id="nextButton" type="button">下一份</button>
            </div>
            <div class="status-card" id="statusCard">
              <strong>状态：</strong>等待操作
            </div>
          </aside>
        </section>

        <section class="mock-log">
          <h2 class="section-title">联调日志</h2>
          <pre id="logOutput"></pre>
        </section>
      </div>
    </main>

    <script>
      const mockQuestions = ${JSON.stringify(mockQuestions)};
      const state = {
        questionIndex: 0,
        selectedScore: null,
        submissions: [],
      };

      const elements = {
        title: document.getElementById("questionTitle"),
        info: document.getElementById("questionInfo"),
        prompt: document.getElementById("questionPrompt"),
        answerImage: document.getElementById("answerImage"),
        scoreButtons: document.getElementById("scoreButtons"),
        submitButton: document.getElementById("submitButton"),
        nextButton: document.getElementById("nextButton"),
        statusCard: document.getElementById("statusCard"),
        logOutput: document.getElementById("logOutput"),
        loadingMask: document.getElementById("loadingMask"),
      };

      function log(message) {
        const timestamp = new Date().toLocaleTimeString("zh-CN", { hour12: false });
        elements.logOutput.textContent = \`[\${timestamp}] \${message}\\n\` + elements.logOutput.textContent;
      }

      function setStatus(message) {
        elements.statusCard.innerHTML = \`<strong>状态：</strong>\${message}\`;
      }

      function currentQuestion() {
        return mockQuestions[state.questionIndex];
      }

      function renderScoreButtons(question) {
        elements.scoreButtons.innerHTML = "";
        const scores = Array.from({ length: question.maxScore + 1 }, (_, index) => index);
        scores.reverse().forEach((score) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "score-btn";
          button.dataset.score = String(score);
          button.textContent = \`\${score}分\`;
          button.addEventListener("click", () => {
            state.selectedScore = score;
            renderScoreButtons(question);
            setStatus(\`已选择 \${score} 分\`);
            log(\`选择分数：\${score}\`);
          });
          if (state.selectedScore === score) {
            button.classList.add("is-selected");
          }
          elements.scoreButtons.append(button);
        });
      }

      function renderQuestion() {
        const question = currentQuestion();
        state.selectedScore = null;
        elements.title.textContent = \`\${question.id} · \${question.title}\`;
        elements.info.textContent = \`满分：\${question.maxScore}分\`;
        elements.prompt.textContent = question.prompt;
        elements.answerImage.src = question.image;
        renderScoreButtons(question);
        setStatus("题目已加载，等待评分");
        log(\`加载题目：\${question.id}\`);
      }

      async function simulateLoading(task) {
        elements.loadingMask.classList.add("is-active");
        await new Promise((resolve) => setTimeout(resolve, 500));
        task();
        await new Promise((resolve) => setTimeout(resolve, 300));
        elements.loadingMask.classList.remove("is-active");
      }

      elements.submitButton.addEventListener("click", async () => {
        const question = currentQuestion();
        if (state.selectedScore === null) {
          setStatus("请先选择分数");
          log("提交失败：尚未选择分数");
          return;
        }

        await simulateLoading(() => {
          state.submissions.push({
            questionId: question.id,
            score: state.selectedScore,
          });
          setStatus(\`已提交 \${question.id}，得分 \${state.selectedScore}\`);
          log(\`提交题目：\${question.id}，分数：\${state.selectedScore}\`);
        });
      });

      elements.nextButton.addEventListener("click", async () => {
        await simulateLoading(() => {
          state.questionIndex = (state.questionIndex + 1) % mockQuestions.length;
          renderQuestion();
          log("切换到下一份");
        });
      });

      renderQuestion();
      log("mock 阅卷页已就绪");
    </script>
    ${
      shouldInjectBrowserAgent
        ? '<script src="/mock/browser-agent.user.js"></script>'
        : '<script>console.warn("browser-agent bundle not found. Run: pnpm --filter browser-agent build");</script>'
    }
  </body>
</html>`;
}
