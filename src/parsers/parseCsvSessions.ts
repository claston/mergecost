import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { AppError } from "../errors/AppError.js";
import type { AiSession } from "../domain/AiSession.js";
import { aiSessionSchema } from "./sessionSchema.js";

function toOptionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : undefined;
}

export function parseCsvSessions(inputPath: string): AiSession[] {
  let records: Record<string, string>[];
  try {
    const content = readFileSync(inputPath, "utf8");
    records = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch {
    throw new AppError("Invalid CSV input file.");
  }

  return records.map((record, index) => {
    const candidate = {
      id: record.id,
      provider: record.provider,
      model: record.model || undefined,
      repoPath: record.repoPath || undefined,
      repoName: record.repoName,
      branch: record.branch,
      startedAt: record.startedAt,
      endedAt: record.endedAt || undefined,
      inputTokens: toOptionalNumber(record.inputTokens),
      outputTokens: toOptionalNumber(record.outputTokens),
      cacheTokens: toOptionalNumber(record.cacheTokens),
      reasoningTokens: toOptionalNumber(record.reasoningTokens),
      totalTokens: toOptionalNumber(record.totalTokens),
      estimatedCostUsd: toOptionalNumber(record.estimatedCostUsd),
    };

    const result = aiSessionSchema.safeParse(candidate);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new AppError(
        `Invalid AI session at index ${index}: ${issue.path.join(".")} is required.`,
      );
    }
    return result.data as AiSession;
  });
}
