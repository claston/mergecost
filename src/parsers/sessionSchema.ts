import { z } from "zod";

export const providerSchema = z.enum([
  "claude_code",
  "codex",
  "cursor",
  "copilot",
  "gemini",
  "unknown",
]);

export const aiSessionSchema = z.object({
  id: z.string().min(1),
  provider: providerSchema,
  model: z.string().optional(),
  repoPath: z.string().optional(),
  repoName: z.string().min(1).optional(),
  branch: z.string().min(1).optional(),
  startedAt: z.string().min(1),
  endedAt: z.string().optional(),
  inputTokens: z.number().nonnegative().optional(),
  outputTokens: z.number().nonnegative().optional(),
  cacheTokens: z.number().nonnegative().optional(),
  reasoningTokens: z.number().nonnegative().optional(),
  totalTokens: z.number().nonnegative().optional(),
  estimatedCostUsd: z.number().nonnegative().optional(),
});
