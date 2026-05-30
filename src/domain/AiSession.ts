export type AiProvider =
  | "claude_code"
  | "codex"
  | "cursor"
  | "copilot"
  | "gemini"
  | "unknown";

export interface AiSession {
  id: string;
  provider: AiProvider;
  model?: string;
  repoPath?: string;
  repoName?: string;
  branch?: string;
  startedAt: string;
  endedAt?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  estimatedCostUsd?: number;
}
