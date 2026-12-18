"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getCompany } from "@/server/companies/get-company";
import { listContacts } from "@/server/contacts/list-contacts";
import { listOfficerGroups } from "@/server/esigning/list-officer-groups";
import { signerSourcesSchema } from "../_lib/wizard-schemas";
import type { SignerSources } from "../_lib/signer-source-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import { contactSignerSource } from "./contact-signer-source";
import { officerPersonSource } from "./officer-person-source";

// The people the signer picker offers: current officers of the company, one row a person however many posts they hold, and contacts
// matching the search text (from two characters).
export async function loadSignerSourcesAction(input: unknown): Promise<ActionResult<SignerSources>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(signerSourcesSchema, input);
    let officers: SignerSources["officers"] = [];
    if (parsed.companyId) {
      const company = await getCompany(ctx, { companyId: parsed.companyId });
      const byId = new Map(company.officers.map((officer) => [officer.id, officer]));
      const groups = await listOfficerGroups(ctx, parsed.companyId);
      const canReadContacts = await hasPermission(ctx, "contacts", "read");
      // The two lists are read one after the other: a person added in between has no record yet and is left for the next load.
      const people = groups.map((ids) => ids.flatMap((id) => byId.get(id) ?? [])).filter((records) => records.length > 0);
      officers = await Promise.all(people.map((records) => officerPersonSource(ctx, records, canReadContacts, parsed.companyId)));
    }
    let contacts: SignerSources["contacts"] = [];
    if (parsed.query.length >= 2) {
      const found = await listContacts(ctx, { search: parsed.query, limit: 8 });
      contacts = await Promise.all(found.map((row) => contactSignerSource(ctx, row.id, parsed.forCompanyId ?? parsed.companyId)));
    }
    return { ok: true, officers, contacts };
  } catch (err) {
    return mapActionError(err);
  }
}
