import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { makeServiceCatalog } from "./make-service-catalog";
import { makeVaultUser } from "./make-vault-user";

const GRANTS: [string, PermissionAction][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["companies", "READ"],
  ["services", "READ"],
  ["contacts", "READ"],
  ["generation", "READ"],
];

// Made-up data for the list scope tests: one service, contact, generated document and envelope for each of two companies, plus
// unlinked records that no company scope should hide from the unscoped lists.
export async function seedTwoCompanyLists(label: string): Promise<{
  workspaceId: string;
  ctx: Ctx;
  a: { id: string; name: string };
  b: { id: string; name: string };
}> {
  const staff = await makeVaultUser(label, GRANTS);
  const { workspaceId, ctx } = staff;
  const b = await db.company.create({ data: { workspaceId, uen: "202699302K", name: "Teh Street Trading Pte. Ltd." } });
  const a = { id: staff.company.id, name: staff.company.name };
  const catalog = await makeServiceCatalog(workspaceId);
  for (const [company, tag] of [
    [a, "A"],
    [b, "B"],
  ] as const) {
    await db.clientService.create({
      data: {
        workspaceId,
        companyId: company.id,
        serviceVariantId: catalog.variant.id,
        serviceName: "Service " + tag,
        familyName: catalog.family.name,
        serviceCadence: "ANNUALLY",
        startDate: new Date("2026-01-01T00:00:00Z"),
        status: "ACTIVE",
      },
    });
    const contact = await db.contact.create({
      data: { workspaceId, fullName: "Contact " + tag, canonicalName: "contact " + tag.toLowerCase() },
    });
    await db.companyContact.create({ data: { workspaceId, companyId: company.id, contactId: contact.id, relationship: "Director" } });
    await db.generatedDocument.create({
      data: { workspaceId, companyId: company.id, title: "Document " + tag, content: "<p>x</p>", createdById: ctx.userId! },
    });
    await createEnvelopeDraft(ctx, { title: "Envelope " + tag, companyId: company.id });
  }
  await db.contact.create({
    data: { workspaceId, fullName: "Contact none", canonicalName: "contact none" },
  });
  await db.generatedDocument.create({
    data: { workspaceId, title: "Document none", content: "<p>x</p>", createdById: ctx.userId! },
  });
  await createEnvelopeDraft(ctx, { title: "Envelope none" });
  return { workspaceId, ctx, a, b };
}
