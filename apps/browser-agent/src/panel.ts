export interface RuntimePanel {
  setStatus(message: string): void;
}

export function createPanel(): RuntimePanel {
  return {
    setStatus(message: string) {
      console.log(`[browser-agent] ${message}`);
    },
  };
}
