import type { AiProvider, AiSession } from "../domain/AiSession.js";

interface PricingByTokens {
  inputPerMillion: number;
  outputPerMillion: number;
  cachePerMillion: number;
  reasoningPerMillion: number;
}

const DEFAULT_PRICING: Record<AiProvider, PricingByTokens> = {
  claude_code: {
    inputPerMillion: 3,
    outputPerMillion: 15,
    cachePerMillion: 0.3,
    reasoningPerMillion: 15,
  },
  codex: {
    inputPerMillion: 1.25,
    outputPerMillion: 10,
    cachePerMillion: 0.125,
    reasoningPerMillion: 10,
  },
  cursor: {
    inputPerMillion: 3,
    outputPerMillion: 15,
    cachePerMillion: 0.3,
    reasoningPerMillion: 15,
  },
  copilot: {
    inputPerMillion: 0,
    outputPerMillion: 0,
    cachePerMillion: 0,
    reasoningPerMillion: 0,
  },
  gemini: {
    inputPerMillion: 1.25,
    outputPerMillion: 5,
    cachePerMillion: 0.125,
    reasoningPerMillion: 5,
  },
  unknown: {
    inputPerMillion: 0,
    outputPerMillion: 0,
    cachePerMillion: 0,
    reasoningPerMillion: 0,
  },
};

const FALLBACK_PRICING_PER_MILLION: Record<AiProvider, number> = {
  claude_code: 8,
  codex: 5,
  cursor: 8,
  copilot: 0,
  gemini: 3,
  unknown: 0,
};

export function calculateSessionTotals(session: AiSession): AiSession {
  const inputTokens = session.inputTokens ?? 0;
  const outputTokens = session.outputTokens ?? 0;
  const cacheTokens = session.cacheTokens ?? 0;
  const reasoningTokens = session.reasoningTokens ?? 0;

  const totalTokens =
    session.totalTokens ??
    inputTokens + outputTokens + cacheTokens + reasoningTokens;

  const estimatedCostUsd =
    session.estimatedCostUsd ??
    calculateEstimatedCost({
      provider: session.provider,
      inputTokens,
      outputTokens,
      cacheTokens,
      reasoningTokens,
      totalTokens,
    });

  return {
    ...session,
    inputTokens,
    outputTokens,
    cacheTokens,
    reasoningTokens,
    totalTokens,
    estimatedCostUsd,
  };
}

function calculateEstimatedCost(args: {
  provider: AiProvider;
  inputTokens: number;
  outputTokens: number;
  cacheTokens: number;
  reasoningTokens: number;
  totalTokens: number;
}): number {
  const pricing = DEFAULT_PRICING[args.provider];

  const hasBreakdown =
    args.inputTokens > 0 ||
    args.outputTokens > 0 ||
    args.cacheTokens > 0 ||
    args.reasoningTokens > 0;

  if (!hasBreakdown) {
    return (args.totalTokens / 1_000_000) * FALLBACK_PRICING_PER_MILLION[args.provider];
  }

  return (
    (args.inputTokens / 1_000_000) * pricing.inputPerMillion +
    (args.outputTokens / 1_000_000) * pricing.outputPerMillion +
    (args.cacheTokens / 1_000_000) * pricing.cachePerMillion +
    (args.reasoningTokens / 1_000_000) * pricing.reasoningPerMillion
  );
}
