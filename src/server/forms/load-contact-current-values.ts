import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import type { MappingTarget } from "./mapping-targets";

// What the contact holds now for the mapped contact fields. The ID number is only ever shown masked.
export async function loadContactCurrentValues(
  ctx: Ctx,
  contactId: string,
  targets: readonly MappingTarget[],
): Promise<Partial<Record<MappingTarget, unknown>>> {
  const scoped = getScopedDb(ctx);
  const contact = await scoped.contact.findFirst({
    where: { id: contactId },
    select: { fullName: true, nationality: true, fullAddress: true, idNumberEncrypted: true, idNumberPrefix: true, idNumberLast4: true },
  });
  if (!contact) return {};
  const values: Partial<Record<MappingTarget, unknown>> = {};
  if (targets.includes("contact.fullName")) values["contact.fullName"] = contact.fullName;
  if (targets.includes("contact.nationality")) values["contact.nationality"] = contact.nationality;
  if (targets.includes("contact.fullAddress")) values["contact.fullAddress"] = contact.fullAddress;
  if (targets.includes("contact.idNumber")) {
    const masked = maskIdNumber(contact.idNumberPrefix, contact.idNumberLast4, contact.idNumberEncrypted !== null);
    values["contact.idNumber"] = masked === null ? null : { masked };
  }
  return values;
}
