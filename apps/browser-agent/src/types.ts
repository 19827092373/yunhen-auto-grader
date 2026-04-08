export interface BrowserAgentConfig {
  apiBaseUrl: string;
  autoSubmit: boolean;
}

declare global {
  interface Window {
    __yunhenConfig?: Partial<BrowserAgentConfig>;
  }
}
