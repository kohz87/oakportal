import type { Prisma } from "@/generated/prisma/client";
import { toInputJson } from "@/server/forms/to-input-json";
import { asRecord } from "./as-record";
import type { AutoApplyMarks } from "./read-auto-apply-marks";

// An item's changes with the automation's marks set to the given ones. Every other key is kept.
export function withAutoApplyMarks(changes: unknown, marks: AutoApplyMarks): Prisma.InputJsonValue {
  const next: Record<string, unknown> = { ...(asRecord(changes) ?? {}), autoAppliedFieldIds: marks.written };
  delete next.autoClaim;
  if (marks.claim && marks.claim.fieldIds.length > 0) next.autoClaim = marks.claim;
  return toInputJson(next);
}
