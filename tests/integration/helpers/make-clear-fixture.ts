import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { makeGenerateFixture } from "./make-generate-fixture";
import { makeMembership } from "./make-membership";
import { makeRole } from "./make-role";
import { makeServiceCatalog } from "./make-service-catalog";
import { makeUser } from "./make-user";
import { personCtx } from "./person-ctx";

const ALL: PermissionAction[] = ["READ", "CREATE", "UPDATE", "DELETE", "APPROVE"];
const OWNER = ["templates", "partials", "bin", "automations", "generation", "companies", "contacts", "vault", "catalog", "billing", "forms", "tasks"].flatMap((one) => ALL.map((action): [string, PermissionAction] => [one, action]));

// A workspace to clear: what makeGenerateFixture has, a letter that prints a section with another inside it, the templates and scopes of a service agreement with everything that keeps them, and an owner.
// Everybody and everything in it is made up.
export async function makeClearFixture(label: string) {
  const doc = (...lines: string[]): TiptapNode => ({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) });
  const t = await makeGenerateFixture(label);
  const workspaceId = t.ws.id;
  const role = await makeRole(workspaceId, OWNER);
  const user = await makeUser({ name: "ZZ UX TEST Owner" });
  await makeMembership(user.id, workspaceId, role.id);
  const owner = personCtx(user.id, workspaceId, role.id);
  const createdById = user.id;
  const section = (name: string, ...lines: string[]) => db.templatePartial.create({ data: { workspaceId, name, displayName: "ZZ " + name, content: "", contentJson: doc(...lines) as unknown as Prisma.InputJsonObject, createdById } });
  const template = (name: string, contentJson: TiptapNode, data: Partial<Prisma.DocumentTemplateUncheckedCreateInput> = {}) =>
    db.documentTemplate.create({ data: { workspaceId, name, content: "", contentJson: contentJson as unknown as Prisma.InputJsonObject, createdById, ...data } });

  const inner = await section("inner", "ZZ inner words for {{company.name}}");
  const foot = await section("foot", "ZZ foot words", "{{> inner}}");
  const loose = await section("loose", "ZZ loose words");
  const standard = await section("standard", "RESOLVED that ZZ standard words.");
  const scope = await section("scope", "ZZ scope words", "{{> within-scope}}");
  const withinScope = await section("within-scope", "ZZ more scope words");
  const oldScope = await section("old-scope", "ZZ old scope words");
  const pastScope = await section("past-scope", "ZZ past scope words");

  const plain = await template("ZZ UX TEST Plain letter", doc("Dear {{company.name}},", "{{> foot}}"));
  const preset = await template("ZZ UX TEST Standard resolutions", doc("ZZ"), { category: "RESOLUTION", resolutionPreset: { subject: "ZZ", sections: [{ id: "one", kind: "PARTIAL", heading: "ZZ", partialId: standard.id }] } });
  const msaWord = await t.wordOf(["company.name"], "ZZ UX TEST Word original");
  await db.documentTemplate.update({ where: { id: msaWord.id }, data: { isActive: false } });
  const msa = await template("ZZ UX TEST Agreement", { type: "doc", content: [{ type: "oakAgreement", attrs: { part: "services" } }] }, { category: "CONTRACT", isActive: false });
  await db.documentTemplateVersion.create({ data: { workspaceId, templateId: msa.id, version: 1, name: msa.name, category: msa.category, compositionType: "STANDARD", pageSize: "A4", content: "", placeholders: [], reason: "converted", details: { sourceTemplateId: msaWord.id }, savedById: createdById } });
  const used = await template("ZZ UX TEST Used by an agreement", doc("Dear {{company.name}},"));
  const byName = await template("ZZ UX TEST Engagement letter", doc("ZZ"));

  const catalog = await makeServiceCatalog(workspaceId);
  await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { sowPartialId: scope.id } });
  await db.serviceVariant.create({ data: { workspaceId, familyId: catalog.family.id, code: "ZZ_OLD_" + workspaceId, name: "ZZ Old service", serviceCadence: "ANNUALLY", sowPartialId: oldScope.id, deletedAt: new Date() } });
  const letter = await db.generatedDocument.create({ data: { workspaceId, title: "ZZ UX TEST Agreement letter", content: "", templateId: used.id, templateVersion: 1, companyId: t.companies[0]!.id, createdById } });
  const agreement = await db.serviceAgreement.create({ data: { workspaceId, generatedDocumentId: letter.id, primaryCompanyId: t.companies[0]!.id, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status: "CANCELLED" } });
  await db.serviceAgreementItem.create({
    data: { workspaceId, agreementId: agreement.id, serviceVariantId: catalog.variant.id, variantVersion: 1, familyNameSnapshot: "ZZ", variantNameSnapshot: "ZZ", serviceCadence: "ANNUALLY", sowPartialId: pastScope.id, partialVersion: 1, partialContentSnapshot: "", partialPlaceholdersSnapshot: [], partialDependencySnapshot: [], startDate: new Date("2026-11-25") },
  });

  // A batch started and not made yet, and one made at once.
  const start = (templateIds: string[]) => startGenerationBatch(owner, { templateIds, companyIds: [t.companies[0]!.id], masterValues: {}, fillDefaults: true });
  const make = async (templateId: string) => {
    const batch = await start([templateId]);
    const made = await generateBatchItem(owner, { batchId: batch.batchId, itemId: batch.items[0]!.itemId });
    return { ...made, documentId: batch.items[0]!.documentId };
  };
  // Every template, version, section and preset of the workspace, as stored.
  const rows = async () => ({
    templates: await db.documentTemplate.findMany({ where: { workspaceId }, orderBy: { id: "asc" } }),
    versions: await db.documentTemplateVersion.findMany({ where: { workspaceId }, orderBy: { id: "asc" } }),
    sections: await db.templatePartial.findMany({ where: { workspaceId }, orderBy: { id: "asc" } }),
    presets: await db.documentTemplatePresetItem.findMany({ where: { workspaceId }, orderBy: { id: "asc" } }),
  });
  const locked = { templateIds: [msa.id, msaWord.id, used.id], sectionIds: [scope.id, withinScope.id, oldScope.id, pastScope.id] };
  return { ...t, owner, ownerId: user.id, section, template, doc, inner, foot, loose, standard, scope, withinScope, oldScope, pastScope, plain, presetTemplate: preset, msa, msaWord, used, byName, catalog, start, make, rows, locked };
}
