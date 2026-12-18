import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { writeEsigningCcEmails } from "@/lib/workspace/write-esigning-cc-emails";
import { requirePersonActor } from "./require-person-actor";
import { esigningCcEntrySchema, esigningCcSchema } from "./schemas";

// Puts one address on, or takes it off, the list every new envelope starts with in CC. Who may, the list's limits and the audit
// entry are those of updateEsigningCcEmails; permission is checked before the list is read.
export async function setEsigningCcEmail(ctx: Ctx, input: unknown): Promise<string[]> {
  const entry = parseOrThrow(esigningCcEntrySchema, input);
  requirePersonActor(ctx);
  await requirePermission(ctx, "workspace", "update");
  const key = entry.email.toLowerCase();
  return writeEsigningCcEmails(ctx, (stored) => {
    const listed = stored.some((item) => item.toLowerCase() === key);
    let next: string[];
    if (!entry.always) next = stored.filter((item) => item.toLowerCase() !== key);
    else next = listed ? stored : [...stored, entry.email];
    return parseOrThrow(esigningCcSchema, { emails: next }).emails;
  });
}
