import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { HIDDEN_CONTACT_KEY } from "@/lib/templates/hidden-contact-key";
import { contactDetailKeys } from "./contact-detail-keys";

// The keys a made document has no value for, as this person may be told: without the right to read contacts, every blank detail of a contact is one
// and the same "a contact detail", so not even which one is blank is told. itemId: the document's batch item, which says who was picked.
export async function hideContactKeys(ctx: Ctx, input: { itemId: string; missing: readonly string[] }): Promise<string[]> {
  if (input.missing.length === 0 || (await hasPermission(ctx, "contacts", "read"))) return [...input.missing];
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { id: input.itemId }, select: { configuration: true } });
  const answers = isRecord(item?.configuration) && isRecord(item.configuration.companyAnswers) ? item.configuration.companyAnswers : {};
  const picked = new Set(Object.entries(answers).flatMap(([key, answer]) => (isRecord(answer) && "person" in answer ? contactDetailKeys(key) : [])));
  return [...new Set(input.missing.map((key) => (/^(contact|selectedContact)\./.test(key) || picked.has(key) ? HIDDEN_CONTACT_KEY : key)))];
}
