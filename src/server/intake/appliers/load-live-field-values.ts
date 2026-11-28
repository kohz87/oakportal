import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadContactCurrentValues } from "@/server/forms/load-contact-current-values";
import type { MappingTarget } from "@/server/forms/mapping-targets";
import { loadCompanySnapshot } from "../extraction/load-company-snapshot";
import { COMPANY_ADDRESS_KEY, COMPANY_KEY_PREFIX, CONTACT_KEY_PREFIX, keyWithin } from "./field-keys";

const CONTACT_LIVE_KEYS = ["contact.fullName", "contact.nationality", "contact.fullAddress"] as const;

// What the record holds right now for the given field keys, in the shapes intake stored as the current value. Keys with no
// live reader (and keys of a record the item is not linked to) are left out, so they are never compared.
export async function loadLiveFieldValues(
  ctx: Ctx,
  links: { companyId: string | null; contactId: string | null },
  fieldKeys: readonly string[],
): Promise<Record<string, unknown>> {
  const live: Record<string, unknown> = {};
  const companyKeys = fieldKeys.filter((key) => key.startsWith(COMPANY_KEY_PREFIX));
  if (links.companyId && companyKeys.length > 0) {
    const companyId = links.companyId;
    const { snapshot } = await getScopedDb(ctx).$transaction((tx) => loadCompanySnapshot(tx, companyId));
    const values = snapshot as unknown as Record<string, unknown>;
    for (const key of companyKeys) {
      const name = key === COMPANY_ADDRESS_KEY ? "registeredAddress" : keyWithin(key, COMPANY_KEY_PREFIX);
      if (name in values) live[key] = values[name];
    }
  }
  const contactKeys = fieldKeys.filter(
    (key): key is MappingTarget => key.startsWith(CONTACT_KEY_PREFIX) && (CONTACT_LIVE_KEYS as readonly string[]).includes(key),
  );
  if (links.contactId && contactKeys.length > 0) {
    const values = await loadContactCurrentValues(ctx, links.contactId, contactKeys);
    for (const key of contactKeys) live[key] = values[key] ?? null;
  }
  return live;
}
