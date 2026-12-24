import type { Ctx } from "@/lib/ctx/types";
import { loadRefParts } from "./load-ref-parts";
import { plainDays } from "./plain-days";

const OWNER_KEY = "newCompany.ownerUserId";
// The labels of these hold a day the server wrote as 2026-12-31.
const DAY_LABELS = ["billing.", "deadline.", "newCompany."];

// The field rows of an agent's proposal as shown: days in their labels read like every other day, and the owner of a new company is a
// name, not an id. Display only; appliers read the stored rows.
export async function showAgentFields<T extends { fieldKey: string; label: string; incomingValue: unknown }>(ctx: Ctx, fields: T[]): Promise<T[]> {
  const owners = fields.flatMap((field) => (field.fieldKey === OWNER_KEY && typeof field.incomingValue === "string" ? [{ kind: "member" as const, id: field.incomingValue }] : []));
  const partOf = await loadRefParts(ctx, owners);
  return fields.map((field) => ({
    ...field,
    label: DAY_LABELS.some((prefix) => field.fieldKey.startsWith(prefix)) ? plainDays(field.label) : field.label,
    incomingValue: field.fieldKey === OWNER_KEY && typeof field.incomingValue === "string" ? partOf({ kind: "member", id: field.incomingValue }).text : field.incomingValue,
  }));
}
