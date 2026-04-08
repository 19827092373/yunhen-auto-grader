export type RuntimePhase =
  | "idle"
  | "matched"
  | "captured"
  | "score-applied"
  | "score-failed"
  | "failed"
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
