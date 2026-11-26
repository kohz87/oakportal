import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { canonicalText } from "./canonical-text";
import { rethrowUniqueConflict } from "./rethrow-unique-conflict";
import { createContactSchema } from "./schemas";

// Creates a contact, with optional email/phone details. The ID number is stored only as ciphertext, last four characters and a keyed hash.
export async function createContact(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "create");
  const data = parseOrThrow(createContactSchema, input);
  const normalized = data.idNumber ? normalizeIdNumber(data.idNumber) : "";
  const idFields = normalized
    ? {
        identificationType: data.identificationType ?? null,
        idNumberEncrypted: encryptIdNumber(normalized),
        idNumberPrefix: idNumberPrefix(normalized),
        idNumberLast4: idNumberLast4(normalized),
        idNumberHash: hashIdNumber(normalized),
      }
    : { identificationType: data.identificationType ?? null, idNumberEncrypted: null, idNumberPrefix: null, idNumberLast4: null, idNumberHash: null };
  return getScopedDb(ctx).$transaction(async (tx) => {
    if (idFields.idNumberHash && idFields.identificationType) {
      const clash = await tx.contact.findFirst({
        where: { identificationType: idFields.identificationType, idNumberHash: idFields.idNumberHash },
        select: { id: true },
      });
      if (clash) throw new ConflictError("A contact with this ID type and number already exists.");
    }
    const created = await tx.contact.create({
      data: {
        workspaceId: ctx.workspaceId,
        contactType: data.contactType ?? "INDIVIDUAL",
        firstName: data.firstName || null,
        lastName: data.lastName || null,
        fullName: data.fullName,
        canonicalName: canonicalText(data.fullName),
        alias: data.alias || null,
        canonicalAlias: data.alias ? canonicalText(data.alias) : null,
        ...idFields,
        nationality: data.nationality || null,
        dateOfBirth: data.dateOfBirth ?? null,
        gender: data.gender ?? null,
        corporateName: data.corporateName || null,
        corporateUen: data.corporateUen || null,
        fullAddress: data.fullAddress || null,
      },
    });
    // Details are written in the same transaction, so one that fails leaves no half-created contact.
    const primaryTaken = new Set<string>();
    for (const detail of data.details) {
      const isPrimary = detail.isPrimary && !primaryTaken.has(detail.detailType);
      if (isPrimary) primaryTaken.add(detail.detailType);
      await tx.contactDetail.create({
        data: {
          workspaceId: ctx.workspaceId,
          contactId: created.id,
          detailType: detail.detailType,
          value: detail.value,
          label: detail.label ?? null,
          description: detail.description ?? null,
          purposes: detail.purposes,
          isPrimary,
          isPoc: detail.isPoc,
        },
      });
    }
    await writeAudit(tx, ctx, {
      action: "CONTACT_CREATED",
      resource: "contacts",
      resourceId: created.id,
      summary: "Created contact " + created.fullName,
      after: { contactType: created.contactType, fullName: created.fullName, identificationType: created.identificationType, details: data.details.length },
    });
    return {
      id: created.id,
      contactType: created.contactType,
      fullName: created.fullName,
      identificationType: created.identificationType,
      idNumberMasked: maskIdNumber(idFields.idNumberPrefix, idFields.idNumberLast4, idFields.idNumberEncrypted !== null),
    };
  }).catch((err) => rethrowUniqueConflict(err, "A contact with this ID type and number already exists."));
}
