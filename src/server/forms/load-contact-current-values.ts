import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import type { MappingTarget } from "./mapping-targets";

// What the contact holds now for the mapped contact fields. The ID number is only ever shown masked.
export async function loadContactCurrentValues(
  ctx: Ctx,
  contactId: string,
  targets: readonly MappingTarget[],
  tx?: ScopedTx,
): Promise<Partial<Record<MappingTarget, unknown>>> {
  const scoped = tx ?? getScopedDb(ctx);
  const contact = await scoped.contact.findFirst({
    where: { id: contactId },
    select: {
      contactType: true, firstName: true, lastName: true, fullName: true, alias: true, nationality: true, dateOfBirth: true,
      gender: true, corporateName: true, corporateUen: true, fullAddress: true, identificationType: true,
      idNumberEncrypted: true, idNumberPrefix: true, idNumberLast4: true,
    },
  });
  if (!contact) return {};
  const row = contact as unknown as Record<string, unknown>;
  const values: Partial<Record<MappingTarget, unknown>> = {};
  for (const target of targets) {
    const name = target.slice("contact.".length);
    if (name === "idNumber") {
      const masked = maskIdNumber(contact.idNumberPrefix, contact.idNumberLast4, contact.idNumberEncrypted !== null);
      values[target] = masked === null ? null : { masked };
    } else if (name in row) {
      const value = row[name];
      values[target] = value instanceof Date ? singaporeDayKey(value) : value;
    }
  }
  return values;
}
