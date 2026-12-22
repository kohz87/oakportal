import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { db } from "@/lib/db/client";

// A made-up contact with an optional email, ID number (an NRIC or FIN, stored as the contacts store it) and profile values.
export async function makeRecordContact(
  workspaceId: string,
  input: { name: string; email?: string; idNumber?: string; nationality?: string | null; fullAddress?: string | null },
) {
  const idNumber = input.idNumber ? normalizeIdNumber(input.idNumber) : null;
  const contact = await db.contact.create({
    data: {
      workspaceId,
      fullName: input.name,
      contactType: "INDIVIDUAL",
      identificationType: idNumber ? (checkNricFin(idNumber) ?? "NRIC") : null,
      idNumberEncrypted: idNumber ? encryptIdNumber(idNumber) : null,
      idNumberPrefix: idNumber ? idNumberPrefix(idNumber) : null,
      idNumberLast4: idNumber ? idNumberLast4(idNumber) : null,
      idNumberHash: idNumber ? hashIdNumber(idNumber) : null,
      nationality: input.nationality ?? null,
      fullAddress: input.fullAddress ?? null,
    },
  });
  if (input.email) {
    await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: input.email } });
  }
  return contact;
}
