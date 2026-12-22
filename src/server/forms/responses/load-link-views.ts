import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "../load-company-names";
import type { ResponseLinks } from "./lock-response-link";

// One link as a screen may show it. Without read on the record, linked is true and id and name are null.
export type ResponseLinkView = { id: string | null; name: string | null; linked: boolean };

// Names the linked company and contact, only for someone who may view that kind of record.
export async function loadLinkViews(ctx: Ctx, links: ResponseLinks): Promise<{ company: ResponseLinkView; contact: ResponseLinkView }> {
  const { companyId, contactId } = links;
  const companyName = companyId && (await hasPermission(ctx, "companies", "read")) ? ((await loadCompanyNames(ctx, [companyId])).get(companyId) ?? null) : null;
  const contacts =
    contactId && (await hasPermission(ctx, "contacts", "read"))
      ? await getScopedDb(ctx).contact.findMany({ where: { id: { in: [contactId] } }, select: { id: true, fullName: true } })
      : [];
  const contactName = contacts.find((contact) => contact.id === contactId)?.fullName ?? null;
  return {
    company: { id: companyName === null ? null : companyId, name: companyName, linked: companyId !== null },
    contact: { id: contactName === null ? null : contactId, name: contactName, linked: contactId !== null },
  };
}
