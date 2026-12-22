import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { loadCompanyCurrentValues } from "@/server/forms/load-company-current-values";
import { loadContactCurrentValues } from "@/server/forms/load-contact-current-values";
import type { MappingTarget } from "@/server/forms/mapping-targets";
import { loadCompanySnapshot } from "../extraction/load-company-snapshot";
import { COMPANY_ADDRESS_KEY, COMPANY_KEY_PREFIX, CONTACT_FIELD_KEYS, CONTACT_KEY_PREFIX, keyWithin } from "./field-keys";

// Every contact field intake writes, except the ID number (its value is only held masked).
const CONTACT_LIVE_KEYS = CONTACT_FIELD_KEYS.map((key) => CONTACT_KEY_PREFIX + key);

// What the record holds right now for the given field keys, in the shapes intake stored as the current value. Keys with no
// live reader (and keys of a record the item is not linked to) are left out, so they are never compared.
export async function loadLiveFieldValues(
  ctx: Ctx,
  links: { companyId: string | null; contactId: string | null },
  fieldKeys: readonly string[],
  // Set to read inside a transaction the caller holds.
  tx?: ScopedTx,
): Promise<Record<string, unknown>> {
  const live: Record<string, unknown> = {};
  const companyKeys = fieldKeys.filter((key) => key.startsWith(COMPANY_KEY_PREFIX));
  if (links.companyId && companyKeys.length > 0) {
    const companyId = links.companyId;
    const { snapshot } = tx ? await loadCompanySnapshot(tx, companyId) : await getScopedDb(ctx).$transaction((own) => loadCompanySnapshot(own, companyId));
    const values = snapshot as unknown as Record<string, unknown>;
    for (const key of companyKeys) {
      const name = key === COMPANY_ADDRESS_KEY ? "registeredAddress" : keyWithin(key, COMPANY_KEY_PREFIX);
      if (name in values) live[key] = values[name];
    }
    // The snapshot holds what a BizFile states; the other company fields come from the same reader the form items use.
    const others = companyKeys.filter((key) => key !== COMPANY_ADDRESS_KEY && !(key in live)) as MappingTarget[];
    if (others.length > 0) Object.assign(live, await loadCompanyCurrentValues(ctx, companyId, others, tx));
  }
  const contactKeys = fieldKeys.filter(
    (key): key is MappingTarget => CONTACT_LIVE_KEYS.includes(key),
  );
  if (links.contactId && contactKeys.length > 0) {
    const values = await loadContactCurrentValues(ctx, links.contactId, contactKeys, tx);
    for (const key of contactKeys) live[key] = values[key] ?? null;
  }
  return live;
}
