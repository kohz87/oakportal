// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { listNeededKeys } from "@/server/generation/list-needed-keys";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { createTemplate } from "@/server/templates/create-template";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The PDF itself is not under test here; the document's text is.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// A made-up number, not a real person's.
const ID = "S1234567D";
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["templates", "CREATE"], ["templates", "UPDATE"], ["companies", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["contacts", "READ"]];
const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, use: SectionAttrs["use"], lines: string[], rule: SectionAttrs["rule"] = null) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, use), rule }, content: lines.map(line) });
const doc = (...content: object[]) => ({ type: "doc", content });
const AGM = doc(
  section("open", "required", ["Bank {{bank}}."]),
  section("fees", "on", ["Fee {{fee_text}}."]),
  section("nominee", "off", ["Nominee {{nominee.name}}, ID {{nominee.idNumber}}."], { field: "has_nominee", op: "equals", value: "Yes" }),
  section("dormant", "off", ["Dormant {{shared_text}}."], { field: "company.name", op: "equals", value: "ZZ UX TEST Co 3" }),
  section("clause", "off", ["{{> zz_terms}}", "Again {{shared_text}}."]),
);

const workspaces: string[] = [];
let unique = 0;
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, count = 2, content: object = AGM) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const user = await makeUser({ name: "ZZ UX TEST Preparer" });
  const role = await makeRole(ws.id, GRANTS);
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const companies = [];
  for (let n = 1; n <= count; n += 1) {
    unique += 1;
    companies.push(await db.company.create({ data: { workspaceId: ws.id, uen: "2019" + String(unique).padStart(5, "0") + "K", name: "ZZ UX TEST Co " + n, entityType: "PRIVATE_LIMITED", status: "LIVE" } }));
  }
  await db.templatePartial.create({ data: { workspaceId: ws.id, name: "zz_terms", content: "", contentJson: doc(line("Terms {{term_text}}.")) as Prisma.InputJsonObject, createdById: user.id } });
  const input = { name: "ZZ UX TEST AGM", category: "RESOLUTION", pageSize: "A4", contentJson: content };
  const template = (await createTemplate(ctx, input)).value;
  await db.documentTemplate.update({ where: { id: template.id }, data: { placeholders: [...(template.placeholders as object[]).filter((entry) => (entry as { key: string }).key !== "nominee.name"), { type: "field", key: "nominee.name", valueType: "person", options: ["directors"] }] as Prisma.InputJsonArray } });
  return { ws, ctx, companies, template, input };
}

// Starts the batch and makes every document, by company.
async function make(ctx: Ctx, input: object) {
  const started = await startGenerationBatch(ctx, input as Parameters<typeof startGenerationBatch>[1]);
  const made = new Map<string, { content: string; missing: string[]; sections: { id: string; on: boolean; by: string }[]; documentId: string }>();
  for (const item of started.items) {
    const result = await generateBatchItem(ctx, { batchId: started.batchId, itemId: item.itemId });
    expect(result.status).toBe("GENERATED");
    const [document, row] = await Promise.all([db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } }), db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: item.itemId } })]);
    made.set(item.companyId, { content: document.content, missing: result.missing, sections: (row.configuration as { sections: { id: string; on: boolean; by: string }[] }).sections, documentId: item.documentId });
  }
  return made;
}
const idAudits = (workspaceId: string) => db.auditLog.count({ where: { workspaceId, action: "GENERATION_ID_NUMBERS_INCLUDED" } });

describe("sections in a batch", () => {
  it("an off section's fields are not missing and do not block, and its ID number is never read, printed or audited", async () => {
    const t = await setup("sections-off", 1);
    const company = t.companies[0]!;
    const officer = await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: company.id, role: "DIRECTOR", name: "ZZ Tan", idNumberEncrypted: encryptText(ID), idNumberPrefix: "S", idNumberLast4: ID.slice(-4), idNumberHash: "zz-" + ID, identificationType: "NRIC" } });
    const base = { templateIds: [t.template.id], companyIds: [company.id], masterValues: { bank: "ZZ Bank", fee_text: "S$1" }, companyAnswers: { [company.id]: { "nominee.name": { person: "officer:" + officer.id } } } };
    const off = (await make(t.ctx, base)).get(company.id)!;
    expect(off.missing).toEqual([]);
    expect(off.content).toContain("Bank ZZ Bank.");
    expect(off.content).not.toMatch(/Nominee|ZZ Tan/);
    expect(off.content).not.toContain(ID);
    expect(await idAudits(t.ws.id)).toBe(0);
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: off.documentId })).resolves.toBeTruthy();

    const on = (await make(t.ctx, { ...base, sections: { batch: { [t.template.id]: { nominee: true } }, companies: {} } })).get(company.id)!;
    expect(on.content).toContain("Nominee ZZ Tan, ID " + ID + ".");
    expect(await idAudits(t.ws.id)).toBe(1);
    const stored = JSON.stringify(await db.documentGenerationBatchItem.findMany({ where: { workspaceId: t.ws.id } }));
    expect(stored).not.toContain(ID);
  });

  it("the company's tick beats the batch's, which beats the rule, which beats the default, for 25 companies", async () => {
    const t = await setup("sections-many", 25);
    const own = Object.fromEntries(t.companies.flatMap((company, index) => (index % 5 === 0 ? [[company.id, { [t.template.id]: { fees: true, dormant: false } }]] : [])));
    const ticks = { batch: { [t.template.id]: { fees: false } }, companies: own };
    const input = { templateIds: [t.template.id], companyIds: t.companies.map(({ id }) => id), masterValues: { bank: "ZZ", has_nominee: "" } };
    const started = await startGenerationBatch(t.ctx, { ...input, sections: ticks });
    const items = await db.documentGenerationBatchItem.findMany({ where: { batchId: started.batchId }, include: { generatedDocument: { select: { companyId: true } } } });
    const stored = new Map(items.map((item) => [item.generatedDocument!.companyId, (item.configuration as { sections: object[] }).sections]));
    t.companies.forEach((company, index) => {
      const has = index % 5 === 0;
      expect(stored.get(company.id)).toEqual([
        { id: "open", on: true, by: "required" },
        { id: "fees", on: has, by: has ? "person" : "batch" },
        { id: "nominee", on: false, by: "default" },
        { id: "dormant", on: index === 2, by: has ? "person" : "rule" },
        { id: "clause", on: false, by: "default" },
      ]);
    });
    // The page shows what the server then does.
    for (const companyId of input.companyIds.slice(0, 6)) {
      const { live } = (await openSetupDocuments(t.ctx, { templateIds: input.templateIds, companyId, open: input.templateIds, masterValues: input.masterValues, sections: { batch: ticks.batch, companies: own[companyId] ? { [companyId]: own[companyId] } : {} } })).documents[0]!;
      expect(live.state.sectionOrder.map((id) => ({ id, on: live.state.sections[id]!.on, by: live.state.sections[id]!.by }))).toEqual(stored.get(companyId));
    }
  });

  it("asks for the fields inside a standard clause, and a field of two sections when either is on", async () => {
    const t = await setup("sections-clause", 1);
    const company = t.companies[0]!;
    const start = (sections: Record<string, boolean>) => make(t.ctx, { templateIds: [t.template.id], companyIds: [company.id], masterValues: { bank: "ZZ", fee_text: "1" }, sections: { batch: { [t.template.id]: sections }, companies: {} } });
    expect((await start({ clause: true })).get(company.id)!.missing.sort()).toEqual(["shared_text", "term_text"]);
    expect((await start({ dormant: true })).get(company.id)!.missing).toEqual(["shared_text"]);
    const blocked = (await start({ clause: true })).get(company.id)!;
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: blocked.documentId })).rejects.toThrow();
    const [source] = (await listGenerationSources(t.ctx)).templates.filter(({ id }) => id === t.template.id);
    expect(source!.placeholderKeys).toContain("term_text");
    // Nobody but a person can switch "clause" on, so an agent is not asked for what only it uses.
    expect((await listNeededKeys(t.ctx, [t.template.id])).get(t.template.id)!.keys).not.toContain("term_text");
  });

  it("checks no typed value that only an off section would use", async () => {
    const t = await setup("sections-check", 1, doc(section("a", "on", ["{{bank}}"]), section("b", "off", ["{{signed_on}}"])));
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { placeholders: [{ key: "bank" }, { key: "signed_on", valueType: "date" }] } });
    const input = { templateIds: [t.template.id], companyIds: [t.companies[0]!.id], masterValues: { bank: "ZZ", signed_on: "not a date" } };
    await expect(startGenerationBatch(t.ctx, input)).resolves.toBeTruthy();
    await expect(startGenerationBatch(t.ctx, { ...input, sections: { batch: { [t.template.id]: { b: true } }, companies: {} } })).rejects.toThrow();
  });

  it("refuses a tick for a required, unknown or other template's section, another company, and any from an agent", async () => {
    const t = await setup("sections-refuse", 2);
    const other = (await createTemplate(t.ctx, { ...t.input, name: "ZZ UX TEST Other", contentJson: doc(section("elsewhere", "off", ["ZZ"])) })).value;
    const [first, second] = t.companies;
    const start = (ctx: Ctx, sections: object) => startGenerationBatch(ctx, { templateIds: [t.template.id], companyIds: [first!.id], masterValues: {}, sections } as Parameters<typeof startGenerationBatch>[1]);
    const batch = (ticks: object, id = t.template.id) => ({ batch: { [id]: ticks }, companies: {} });
    await expect(start(t.ctx, batch({ open: false }))).rejects.toThrow("always on");
    await expect(start(t.ctx, batch({ nothing: true }))).rejects.toThrow("does not have it any more");
    await expect(start(t.ctx, batch({ elsewhere: true }))).rejects.toThrow("does not have it any more");
    await expect(start(t.ctx, batch({ elsewhere: true }, other.id))).rejects.toThrow("not in this batch");
    await expect(start(t.ctx, { batch: {}, companies: { [second!.id]: { [t.template.id]: { fees: false } } } })).rejects.toThrow("not in this batch");
    const agent: Ctx = { ...t.ctx, actor: "agent", channel: "mcp", agentAct: "generate_document" };
    await expect(start(agent, batch({ fees: false }))).rejects.toThrow("Only a person");
    expect(await db.documentGenerationBatch.count({ where: { workspaceId: t.ws.id } })).toBe(0);
  });

  it("makes the document from the version the page showed, even when the template is saved before or after Generate", async () => {
    const t = await setup("sections-version", 1);
    const company = t.companies[0]!;
    const newer = doc(section("open", "required", ["Newer {{bank}}."]));
    const seen = { [t.template.id]: t.template.version };
    const input = { templateIds: [t.template.id], companyIds: [company.id], masterValues: { bank: "ZZ Bank", fee_text: "1" }, sections: { batch: { [t.template.id]: { fees: false } }, companies: {} } };
    const started = await startGenerationBatch(t.ctx, { ...input, templateVersions: seen });
    await updateTemplate(t.ctx, t.template.id, { ...t.input, contentJson: newer });
    // Started before the save.
    await generateBatchItem(t.ctx, { batchId: started.batchId, itemId: started.items[0]!.itemId });
    const before = await db.generatedDocument.findUniqueOrThrow({ where: { id: started.items[0]!.documentId } });
    expect([before.content.includes("Bank ZZ Bank."), before.content.includes("Newer"), before.content.includes("Fee "), before.templateVersion]).toEqual([true, false, false, t.template.version]);
    // Opened before the save, generated after it.
    expect((await make(t.ctx, { ...input, templateVersions: seen })).get(company.id)!.content).toContain("Bank ZZ Bank.");
    // Without a version the newest text is used, whose sections are others: one that was switched on is missed, by name.
    await expect(startGenerationBatch(t.ctx, { ...input, sections: { batch: { [t.template.id]: { fees: true } }, companies: {} } })).rejects.toThrow("was switched on here");
    await expect(startGenerationBatch(t.ctx, { ...input, templateVersions: { [t.template.id]: 99 } })).rejects.toThrow("has changed");
  });

  it("a saved wizard draft gives its ticks back, and an older draft has none", async () => {
    const t = await setup("sections-draft", 1);
    const sectionTicks = { batch: { [t.template.id]: { fees: false } }, companies: { [t.companies[0]!.id]: { [t.template.id]: { nominee: true } } } };
    const state = { step: 3, templateIds: [t.template.id], companyIds: [t.companies[0]!.id], category: "All", query: "", masterValues: { has_nominee: "Yes" } };
    const saved = await saveWizardDraft(t.ctx, { state: { ...state, sectionTicks } });
    expect((await getWizardDraft(t.ctx, saved.id)).state).toMatchObject({ sectionTicks, masterValues: { has_nominee: "Yes" } });
    const older = await saveWizardDraft(t.ctx, { state });
    expect((await getWizardDraft(t.ctx, older.id)).state.sectionTicks).toEqual({ batch: {}, companies: {} });
  });

  it("another workspace's company or template gives nothing about its records", async () => {
    const [t, stranger] = [await setup("sections-own", 1), await setup("sections-stranger", 1)];
    const ask = (templateId: string, companyId: string) => openSetupDocuments(stranger.ctx, { templateIds: [templateId], companyId, open: [templateId] });
    await expect(ask(stranger.template.id, t.companies[0]!.id)).rejects.toThrow("no longer available");
    await expect(ask(t.template.id, stranger.companies[0]!.id)).rejects.toThrow();
  });
});
