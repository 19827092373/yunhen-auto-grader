export interface RuntimePanel {
  setStatus(message: string): void;
}

export function createPanel(): RuntimePanel {
  const panelId = "yunhen-auto-grader-panel";
  let panel = document.getElementById(panelId);

  if (!panel) {
    panel = document.createElement("div");
    panel.id = panelId;
    panel.setAttribute(
      "style",
      [
        "position:fixed",
        "right:16px",
        "bottom:16px",
        "z-index:2147483647",
        "max-width:360px",
        "padding:12px 14px",
        "border-radius:12px",
        "background:rgba(17,24,39,0.92)",
        "color:#f9fafb",
        "font:13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace",
        "box-shadow:0 12px 30px rgba(0,0,0,0.28)",
        "white-space:pre-wrap",
      ].join(";"),
    );
    document.body.append(panel);
  }

  return {
    setStatus(message: string) {
      panel!.textContent = `Yunhen Auto Grader\n${message}`;
      console.log(`[browser-agent] ${message}`);
    },
  };
}
