"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { listContacts } from "@/server/contacts/list-contacts";
import { linkContactToCompany } from "@/server/contacts/link-contact-to-company";
import type { ActionResult } from "../../../_shared/action-result";
import type { ContactHit } from "./contact-hit";
import { formFlag } from "./form-flag";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

export type LinkContactResult = ActionResult<{ linked: boolean; hits: ContactHit[]; searchTerm: string }>;

// One action for the link dialog. "search" returns matching contacts (no ID numbers); "link" links the chosen one.
export async function linkContactAction(_previous: unknown, formData: FormData): Promise<LinkContactResult> {
  const companyId = formText(formData, "companyId") ?? "";
  const intent = formText(formData, "intent");
  try {
    const ctx = await requireCtx();
    if (intent === "search") {
      const searchTerm = formText(formData, "search") ?? "";
      const rows = await listContacts(ctx, { search: searchTerm || undefined, limit: 20 });
      const hits = rows.map((row) => ({ id: row.id, fullName: row.fullName, contactType: row.contactType }));
      return { ok: true, linked: false, hits, searchTerm };
    }
    await linkContactToCompany(ctx, {
      companyId,
      contactId: formText(formData, "contactId"),
      relationship: formText(formData, "relationship"),
      isPrimary: formFlag(formData, "isPrimary"),
      isPoc: formFlag(formData, "isPoc"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true, linked: true, hits: [], searchTerm: "" };
}
