import { existsSync, readFileSync } from "node:fs";
import type { UsageLedgerEvent } from "../domain/UsageLedgerEvent.js";

export function readUsageLedger(inputPath: string): UsageLedgerEvent[] {
  if (!existsSync(inputPath)) return [];
  const lines = readFileSync(inputPath, "utf8").split("\n").filter((line) => line.trim());
  const events: UsageLedgerEvent[] = [];
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line) as UsageLedgerEvent;
      if (parsed?.eventId && parsed?.usageStartedAt) events.push(parsed);
    } catch {
      // ignore invalid jsonl lines
    }
  }
  return events;
}
