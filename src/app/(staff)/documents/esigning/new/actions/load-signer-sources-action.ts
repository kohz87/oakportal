"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getCompany } from "@/server/companies/get-company";
import { listContacts } from "@/server/contacts/list-contacts";
import { signerSourcesSchema } from "../_lib/wizard-schemas";
import type { SignerSources } from "../_lib/signer-source-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import { contactSignerSource } from "./contact-signer-source";
import { officerSignerSource } from "./officer-signer-source";

// The people the signer picker offers: current officers of the company, and contacts matching the search text (or the first few, alphabetically, when asked to browse).
export async function loadSignerSourcesAction(input: unknown): Promise<ActionResult<SignerSources>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(signerSourcesSchema, input);
    let officers: SignerSources["officers"] = [];
    if (parsed.companyId) {
      const company = await getCompany(ctx, { companyId: parsed.companyId });
      const current = company.officers.filter((officer) => officer.isCurrent);
      const canReadContacts = await hasPermission(ctx, "contacts", "read");
      officers = await Promise.all(current.map((officer) => officerSignerSource(ctx, officer, canReadContacts)));
    }
    let contacts: SignerSources["contacts"] = [];
    const searching = parsed.query.length >= 2;
    if (searching || parsed.browse) {
      const found = await listContacts(ctx, { search: searching ? parsed.query : undefined, limit: 8 });
      contacts = await Promise.all(found.map((row) => contactSignerSource(ctx, row.id)));
    }
    return { ok: true, officers, contacts };
  } catch (err) {
    return mapActionError(err);
  }
}
