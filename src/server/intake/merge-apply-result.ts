import type { Prisma } from "@/generated/prisma/client";

export interface ApplyResultRecord {
  outcome: string;
  appliedFieldKeys: string[];
  failures: string[];
}

// Keeps the proposal's own changes and records what the apply run did beside them.
export function mergeApplyResult(changes: Prisma.JsonValue, result: ApplyResultRecord): Prisma.InputJsonObject {
  const base = changes && typeof changes === "object" && !Array.isArray(changes) ? changes : {};
  return { ...base, applyResult: { ...result } } as Prisma.InputJsonObject;
}
