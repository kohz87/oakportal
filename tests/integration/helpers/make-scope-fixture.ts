import { createHash } from "node:crypto";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { loadVariantSnapshot } from "@/server/agreements/load-variant-snapshot";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { makeServiceCatalog } from "./make-service-catalog";
import { makeVaultUser } from "./make-vault-user";

const GRANTS = "billing:READ billing:UPDATE billing:CREATE catalog:READ catalog:UPDATE companies:READ templates:READ partials:READ partials:UPDATE partials:CREATE generation:CREATE generation:READ generation:UPDATE vault:CREATE vault:READ services:READ services:CREATE esigning:CREATE esigning:READ esigning:UPDATE esigning:APPROVE backup:READ backup:CREATE backup:UPDATE"
  .split(" ")
  .map((one) => one.split(":") as [string, PermissionAction]);

// The two stubs as Oakcloud writes them (oakdoc-partial.service.ts and oakdoc-partials.ts there): the text of a section that is a Word file, and an agreement's copy of one.
const RECORD_STUB = '<p data-oakdoc-partial="true">Word-native partial. Open the Word document to edit its content.</p>';

type Scope = { content: string; contentJson?: Prisma.InputJsonValue; version?: number };

// A workspace with a service, its scope of work, an Oakportal letter that prints services, and agreements whose copy of the scope is what a test says. All of it is made up.
export async function makeScopeFixture(label: string) {
  const t = await makeVaultUser(label, GRANTS);
  const { workspaceId, userId, company } = t;
  const { variant } = await makeServiceCatalog(workspaceId);
  const contentJson = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ Letter" }] }, { type: "oakAgreement", attrs: { prints: { part: "services", newPage: false, align: null } } }] };
  const template = await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST Letter", category: "CONTRACT", content: "<p>ZZ</p>", contentJson, placeholders: [], createdById: userId } });
  let count = 0;
  const pinnedStub = (pin: object) => '<div data-oakdoc-sow="' + encodeURIComponent(JSON.stringify({ schemaVersion: 1, pin, fieldTags: [] })) + '"><p>This scope of work is a Word partial and appears in the OakDoc version of this agreement.</p></div>';

  // A Word file as a section's record names it. stored false: the file never came over.
  const word = async (bytes: Uint8Array, stored = true) => {
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const storageKey = workspaceId + "/template-partials/zz-" + ++count + "/oakdoc/" + sha256 + ".docx";
    if (stored) await getStorageProvider().put(storageKey, bytes);
    return { oakDoc: { storageKey, sha256, fileName: "ZZ.docx", fileSize: bytes.byteLength, fieldTags: [], schemaVersion: 1 }, oakDocPartials: [] };
  };
  const scope = async ({ content, contentJson: json, version = 1 }: Scope) => {
    const made = await db.templatePartial.create({ data: { workspaceId, name: "zz-scope-" + ++count, displayName: "ZZ UX TEST Scope " + count, category: "AGREEMENT", content, contentJson: json, version, createdById: userId } });
    await db.serviceVariant.update({ where: { id: variant.id }, data: { sowPartialId: made.id } });
    return made;
  };
  // A scope written in Oakportal, one line a paragraph, and the copy of it a new agreement keeps: both as they are saved. It goes past the check on publishing, which refuses a link among other words, because older sections have some.
  const written = async (...lines: string[]) => {
    const name = "zz-written-" + ++count;
    const contentJson = { type: "doc", content: lines.map((line) => ({ type: "paragraph", content: line === "" ? [] : [{ type: "text", text: line }] })) };
    const { content, contentJson: kept, placeholders } = prepareTemplateWrite(contentJson);
    const scope = await db.templatePartial.create({ data: { workspaceId, name, displayName: "ZZ UX TEST Scope " + count, category: "AGREEMENT", content, contentJson: kept, placeholders, createdById: userId } });
    await db.serviceVariant.update({ where: { id: variant.id }, data: { sowPartialId: scope.id } });
    return { scope, copy: (await loadVariantSnapshot(t.ctx, variant.id)).partialContent };
  };
  // An agreement drafted as the page does it, with the scope the service has now, and its letter.
  const drafted = async () => {
    const officer = await db.companyOfficer.create({ data: { workspaceId, companyId: company.id, role: "DIRECTOR", name: "ZZ Director " + ++count, isCurrent: true } });
    const { agreementId, generatedDocumentId } = await createAgreementDraft(t.ctx, {
      primaryCompanyId: company.id, relatedCompanyIds: [], templateId: template.id, agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12, representativeOfficerIds: [officer.id], signerOfficerIds: [officer.id],
      items: [{ serviceVariantId: variant.id, entityCompanyIds: [company.id], startDate: "2026-12-01", endDate: null, fieldValues: { ya: "2026" }, feeLines: [{ companyId: company.id, description: "ZZ Fee", amountCents: 100, billingFrequency: "ANNUALLY" }] }],
    });
    const item = await db.serviceAgreementItem.findFirstOrThrow({ where: { agreementId } });
    return { agreementId, letterId: generatedDocumentId, item, letter: () => db.generatedDocument.findUniqueOrThrow({ where: { id: generatedDocumentId } }) };
  };
  // An agreement of the company with one service for each copy, all pinned from the section at this version.
  const agreement = async (sowPartialId: string, copies: readonly string[], partialVersion = 1, status: "DRAFT" | "EFFECTIVE" = "DRAFT") => {
    const letter = await db.generatedDocument.create({ data: { workspaceId, companyId: company.id, title: "ZZ UX TEST Letter", content: "", placeholderData: {}, createdById: userId, status: "DRAFT" } });
    const row = await db.serviceAgreement.create({ data: { workspaceId, generatedDocumentId: letter.id, primaryCompanyId: company.id, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status, entities: { create: { companyId: company.id, nameSnapshot: company.name, uenSnapshot: company.uen, displayOrder: 0 } } } });
    const items = [];
    for (const [displayOrder, partialContentSnapshot] of copies.entries()) {
      items.push(await db.serviceAgreementItem.create({
        data: {
          workspaceId, agreementId: row.id, serviceVariantId: variant.id, variantVersion: 1, familyNameSnapshot: "ZZ Family", variantNameSnapshot: "ZZ Service " + (displayOrder + 1), serviceCadence: "ANNUALLY",
          sowPartialId, partialVersion, partialContentSnapshot, partialPlaceholdersSnapshot: [], partialDependencySnapshot: [], startDate: new Date("2026-12-01"), displayOrder, fieldValues: { visits: "four" }, createdAt: new Date("2026-08-03T04:00:00Z"),
        },
      }));
    }
    return { id: row.id, items };
  };
  // The letter's blocks, with the services in a section that is off when asked.
  const setLetter = async (parts: readonly ("services" | "fees" | "companies")[], isOff = false) => {
    const block = (part: string) => ({ type: "oakAgreement", attrs: { prints: part === "services" ? { part, newPage: false, align: null } : part === "fees" ? { part, rows: null } : { part, lines: null } } });
    const section = (id: string, use: string, content: object[]) => ({ type: "oakSection", attrs: { id, title: "ZZ " + id, use, rule: null, numbered: false, pageBreakBefore: false, repeat: null }, content });
    const line = { type: "paragraph", content: [{ type: "text", text: "ZZ Letter" }] };
    const content = isOff ? [section("zz-first", "required", [line]), section("zz-scope", "off", parts.map(block))] : [line, ...parts.map(block)];
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: { type: "doc", content } } });
  };
  const own = (agreementId: string) => ({ [company.id]: { [template.id]: { agreementId } } });
  // The page Fill in and edit, as the person opens it for one agreement.
  const open = (agreementId: string) => openSetupDocuments(t.ctx, { templateIds: [template.id], companyId: company.id, open: [template.id], own: own(agreementId) });
  return { ...t, variant, template, word, scope, written, drafted, setLetter, agreement, own, open, RECORD_STUB, pinnedStub };
}
