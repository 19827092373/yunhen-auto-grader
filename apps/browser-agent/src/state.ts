export type RuntimePhase =
  | "idle"
  | "matched"
  | "score-applied"
  | "score-failed"
  | "submitted";

export interface RuntimeState {
  getPhase(): RuntimePhase;
  setPhase(phase: RuntimePhase): void;
}

export function createRuntimeState(): RuntimeState {
  let phase: RuntimePhase = "idle";

  return {
    getPhase() {
      return phase;
    },
    setPhase(nextPhase) {
      phase = nextPhase;
    },
  };
}
