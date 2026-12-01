import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { contactChangeText } from "./contact-change-text";
import { idNumberProblem } from "./id-number-problem";
import { canonicalText } from "./canonical-text";
import { idTypeApplies } from "./id-type-applies";
import type { updateContactSchema } from "./schemas";

export type ContactPatch = Omit<z.output<typeof updateContactSchema>, "contactId">;

// The body of updateContact, inside a transaction the caller already holds, so the contact edit form can save the contact and its
// main email and phone together. A new ID number is re-encrypted and re-hashed.
export async function updateContactInTx(tx: ScopedTx, ctx: Ctx, contactId: string, patch: ContactPatch) {
  const before = await tx.contact.findFirst({ where: { id: contactId, deletedAt: null } });
  if (!before) throw new NotFoundError("Contact not found.");
  const data: Prisma.ContactUncheckedUpdateInput = {};
  if (patch.contactType !== undefined) data.contactType = patch.contactType;
  if (patch.firstName !== undefined) data.firstName = patch.firstName || null;
  if (patch.lastName !== undefined) data.lastName = patch.lastName || null;
  if (patch.fullName !== undefined) {
    data.fullName = patch.fullName;
    data.canonicalName = canonicalText(patch.fullName);
  }
  if (patch.alias !== undefined) {
    data.alias = patch.alias || null;
    data.canonicalAlias = patch.alias ? canonicalText(patch.alias) : null;
  }
  if (patch.nationality !== undefined) data.nationality = patch.nationality || null;
  if (patch.dateOfBirth !== undefined) data.dateOfBirth = patch.dateOfBirth;
  if (patch.gender !== undefined) data.gender = patch.gender;
  if (patch.corporateName !== undefined) data.corporateName = patch.corporateName || null;
  if (patch.corporateUen !== undefined) data.corporateUen = patch.corporateUen || null;
  if (patch.fullAddress !== undefined) data.fullAddress = patch.fullAddress || null;

  const normalized = patch.idNumber ? normalizeIdNumber(patch.idNumber) : "";
  // A changed contact type never relabels the saved number: it is kept (with its own type) only when that type still
  // applies to the new contact type, otherwise it is cleared unless a new number is typed with the save.
  const typeChanged = patch.contactType !== undefined && patch.contactType !== before.contactType;
  const keepSaved = !typeChanged || (!normalized && idTypeApplies(patch.contactType!, before.identificationType));
  const clearSaved = typeChanged && !normalized && !keepSaved;
  const typedType = typeChanged && !normalized && keepSaved ? undefined : patch.identificationType;
  const nextType = clearSaved ? (patch.identificationType ?? null) : (typedType ?? before.identificationType);
  if (typedType !== undefined || clearSaved) data.identificationType = nextType;
  // A contact that becomes an individual never keeps a company UEN or company name, whether or not a new number is typed.
  if (typeChanged && patch.contactType === "INDIVIDUAL") {
    data.corporateUen = null;
    data.corporateName = null;
  }
  if (clearSaved) {
    data.idNumberEncrypted = null;
    data.idNumberPrefix = null;
    data.idNumberLast4 = null;
    data.idNumberHash = null;
  }
  if (normalized) {
    if (!nextType) {
      throw new ValidationError("Some fields are invalid", { identificationType: ["Choose the ID type for this number."] });
    }
    // The schema only sees a type sent in the same patch; check against the stored type too.
    const problem = idNumberProblem(nextType, normalized);
    if (problem) throw new ValidationError("Some fields are invalid", { idNumber: [problem] });
    data.identificationType = nextType;
    data.idNumberEncrypted = encryptIdNumber(normalized);
    data.idNumberPrefix = idNumberPrefix(normalized);
    data.idNumberLast4 = idNumberLast4(normalized);
    data.idNumberHash = hashIdNumber(normalized);
  }
  const hash = "idNumberHash" in data ? (data.idNumberHash as string | null) : before.idNumberHash;
  if (hash && nextType && (normalized || nextType !== before.identificationType)) {
    const clash = await tx.contact.findFirst({
      where: { identificationType: nextType, idNumberHash: hash, id: { not: contactId } },
      select: { id: true },
    });
    if (clash) throw new ConflictError("Another contact already has this ID type and number.");
  }

  const after = await tx.contact.update({ where: { id: contactId }, data });
  // Retyping the number that is already saved is not a change: only a different number (by its hash), or a cleared one, is.
  const idNumberChanged = (normalized !== "" && hashIdNumber(normalized) !== before.idNumberHash) || (clearSaved && before.idNumberHash !== null);
  const changes = contactChangeText(before, after, idNumberChanged);
  await writeAudit(tx, ctx, {
    action: "CONTACT_UPDATED",
    resource: "contacts",
    resourceId: contactId,
    summary: "Updated contact " + after.fullName + (changes ? " (" + changes + ")" : ""),
    before: { fullName: before.fullName, contactType: before.contactType, nationality: before.nationality, identificationType: before.identificationType },
    after: { changedFields: Object.keys(data), idNumberChanged, fullName: after.fullName, contactType: after.contactType, nationality: after.nationality, identificationType: after.identificationType },
  });
  return {
    id: after.id,
    contactType: after.contactType,
    fullName: after.fullName,
    identificationType: after.identificationType,
    idNumberMasked: maskIdNumber(after.idNumberPrefix, after.idNumberLast4, after.idNumberEncrypted !== null),
  };
}
