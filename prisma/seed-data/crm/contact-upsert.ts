import { encryptIdNumber } from "../../../src/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "../../../src/lib/crypto/id-number/hash-id-number";
import { idNumberPrefix } from "../../../src/lib/crypto/id-number/id-number-prefix";
import { idNumberLast4 } from "../../../src/lib/crypto/id-number/id-number-last4";
import type { ContactSeed } from "./contacts-data";
import type { SeedDb } from "./types";

export async function upsertContact(db: SeedDb, workspaceId: string, seed: ContactSeed): Promise<string> {
  const existing = await db.contactDetail.findFirst({
    where: { workspaceId, detailType: "EMAIL", value: seed.email },
    select: { contactId: true },
  });
  const parts = seed.name.split(" ");
  const fields = {
    contactType: seed.corporate ? ("CORPORATE" as const) : ("INDIVIDUAL" as const),
    firstName: seed.corporate ? null : parts.slice(0, -1).join(" "),
    lastName: seed.corporate ? null : (parts[parts.length - 1] ?? null),
    fullName: seed.name,
    canonicalName: seed.name.toLowerCase(),
    corporateName: seed.corporate ? seed.name : null,
    corporateUen: seed.corporate ? seed.idNumber : null,
    identificationType: seed.idType,
    idNumberEncrypted: encryptIdNumber(seed.idNumber),
    idNumberPrefix: idNumberPrefix(seed.idNumber),
    idNumberLast4: idNumberLast4(seed.idNumber),
    idNumberHash: hashIdNumber(seed.idNumber),
    nationality: seed.nationality,
    isActive: true,
  };
  if (existing?.contactId) {
    await db.contact.update({ where: { id: existing.contactId }, data: fields });
    return existing.contactId;
  }
  const created = await db.contact.create({ data: { workspaceId, ...fields } });
  return created.id;
}
