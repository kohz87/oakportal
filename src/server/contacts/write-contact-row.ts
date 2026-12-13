import type { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { canonicalText } from "./canonical-text";
import type { createContactSchema } from "./schemas";

// The ID-number columns of a contact, as createContact computes them.
export interface ContactIdFields {
  identificationType: z.output<typeof createContactSchema>["identificationType"] | null;
  idNumberEncrypted: string | null;
  idNumberPrefix: string | null;
  idNumberLast4: string | null;
  idNumberHash: string | null;
}

// Writes one contact, its details and the CONTACT_CREATED audit entry inside the caller's transaction. The caller has checked
// the contacts create permission and any ID-number clash. Returns the created row.
export async function writeContactRow(
  tx: ScopedTx,
  ctx: Ctx,
  data: z.output<typeof createContactSchema>,
  idFields: ContactIdFields = { identificationType: data.identificationType ?? null, idNumberEncrypted: null, idNumberPrefix: null, idNumberLast4: null, idNumberHash: null },
) {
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
  return created;
}
