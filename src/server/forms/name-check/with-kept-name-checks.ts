import type { Ctx } from "@/lib/ctx/types";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { loadKeptNameChecks } from "./load-kept-name-checks";

// The questions with what the draft remembers about each company name check, for the page to show again. Unchanged when there is
// no draft or no company name question. A failed read shows nothing, which only means the person checks again.
export async function withKeptNameChecks(ctx: Ctx, fields: PublicFormField[], draftId: string | null): Promise<PublicFormField[]> {
  if (draftId === null || !fields.some((field) => field.type === "COMPANY_NAME_CHECK")) return fields;
  const kept = await loadKeptNameChecks(ctx, draftId).catch(() => null);
  if (!kept) return fields;
  return fields.map((field) => (field.type === "COMPANY_NAME_CHECK" ? { ...field, nameCheck: { seen: kept.seen[field.key] ?? null, result: kept.results[field.key] ?? null } } : field));
}
