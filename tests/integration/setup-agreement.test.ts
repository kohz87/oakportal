// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { documentView } from "@/app/(staff)/documents/generate/_lib/document-view";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "required"), ...attrs }, content });
const COMPANIES: TiptapNode = { type: "oakAgreement", attrs: { prints: { part: "companies", lines: null } } };
let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let templateId = "";
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("setup-agreement");
  templateId = await template("ZZ UX TEST Service letter", { type: "doc", content: [section("open", {}, line("Letter to {{company.name}}, for:"), COMPANIES)] });
});
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});
const template = async (name: string, contentJson: object, content = "<p>ZZ</p>") => (await db.documentTemplate.create({ data: { workspaceId: t.workspaceId, name, category: "CONTRACT", content, contentJson: contentJson as Prisma.InputJsonObject, placeholders: [], createdById: t.userId } })).id;
async function agreement(companyId: string, status: "DRAFT" | "CANCELLED", name: string) {
  const letter = await db.generatedDocument.create({ data: { workspaceId: t.workspaceId, companyId, title: name, content: "", placeholderData: {}, createdById: t.userId, status: "DRAFT" } });
  return (await db.serviceAgreement.create({ data: { workspaceId: t.workspaceId, generatedDocumentId: letter.id, primaryCompanyId: companyId, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status, entities: { create: { companyId, nameSnapshot: "Kopi Lane Holdings Pte. Ltd.", uenSnapshot: "201812345K", displayOrder: 0 } } } })).id;
}
const open = (id: string, more: object = {}) => openSetupDocuments(t.ctx, { templateIds: [id], companyId: t.company.id, open: [id], ...more });
const start = (id: string, more: object = {}) => startGenerationBatch(t.ctx, { templateIds: [id], companyIds: [t.company.id], fillDefaults: true, ...more });

describe("a template that prints a service agreement (integration)", () => {
  it("asks for the agreement, says when there is none, takes the only one, and prints nothing without one", async () => {
    const other = await db.company.create({ data: { workspaceId: t.workspaceId, uen: "201812399K", name: "ZZ UX TEST Other Pte. Ltd." } });
    const foreign = await agreement(other.id, "DRAFT", "ZZ Foreign");
    await agreement(t.company.id, "CANCELLED", "ZZ Cancelled");
    const none = await open(templateId);
    expect(none.documents).toEqual([]);
    expect(none.agreements[templateId]).toEqual({ chosen: null, options: [], readable: true });
    expect(none.problems.map((one) => one.message)).toEqual(["Kopi Lane Holdings Pte. Ltd. has no service agreement yet. The ZZ UX TEST Service letter needs one."]);
    await expect(start(templateId)).rejects.toThrow("has no service agreement yet");

    const first = await agreement(t.company.id, "DRAFT", "ZZ First");
    const one = await open(templateId);
    expect(one.agreements[templateId]!.chosen).toBe(first);
    expect(one.settled.own).toEqual({ [templateId]: { agreementId: first } });
    expect(one.problems).toEqual([]);

    const second = await agreement(t.company.id, "DRAFT", "ZZ Second");
    const two = await open(templateId);
    expect(two.agreements[templateId]!.options.map(({ title }) => title).sort()).toEqual(["ZZ First", "ZZ Second"]);
    expect(two.documents).toEqual([]);
    expect(two.problems[0]!.message).toContain("Choose which agreement of Kopi Lane Holdings Pte. Ltd.");
    for (const wrong of [foreign, "zz-none"]) await expect(start(templateId, { own: { [t.company.id]: { [templateId]: { agreementId: wrong } } } })).rejects.toThrow("Choose which agreement");

    const own = { [t.company.id]: { [templateId]: { agreementId: second } } };
    const chosen = await open(templateId, { own });
    expect(chosen.documents[0]!.live.state.agreement!.entities.map(({ name }) => name)).toEqual(["Kopi Lane Holdings Pte. Ltd."]);
    const { batchId, items } = await start(templateId, { own });
    expect((await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId, shown: JSON.stringify(chosen.documents[0]!.live) })).status).toBe("GENERATED");
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } })).content).toContain(renderLiveHtml(chosen.documents[0]!.live).match(/Letter to[^<]*/)![0]);
  }, 60_000);

  it("has the dates and term of the agreement chosen for it, which nobody types, and prints none that was cancelled meanwhile", async () => {
    const id = await template("ZZ UX TEST Terms", { type: "doc", content: [section("open", {}, line("Agreed {{agreement.agreementDate}} from {{agreement.effectiveDate}} for {{agreement.term}}.")), section("long", { use: "off", rule: { field: "agreement.termMonths", op: "equals", value: "24" } }, line("ZZ Two years.")), section("who", {}, COMPANIES)] });
    const chosen = await agreement(t.company.id, "DRAFT", "ZZ Terms");
    await db.serviceAgreement.update({ where: { id: chosen }, data: { termMonths: 24, effectiveDate: new Date("2027-01-01") } });
    const own = { [t.company.id]: { [id]: { agreementId: chosen } } };
    const said = "Agreed 25 Nov 2026 from 1 Jan 2027 for 2 years.";
    const { documents, problems } = await open(id, { own });
    expect(problems).toEqual([]);
    const shown = renderLiveHtml(documents[0]!.live);
    expect(shown).toContain(said);
    expect(shown).toContain("ZZ Two years.");
    const make = async () => {
      const { batchId, items } = await start(id, { own });
      return { making: () => generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId }), stored: () => db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } }) };
    };
    const good = await make();
    expect((await good.making()).status).toBe("GENERATED");
    expect((await good.stored()).content).toContain(said);
    // What somebody types instead stays.
    expect(renderLiveHtml((await open(id, { own, masterValues: { "agreement.term": "ZZ one season" } })).documents[0]!.live)).toContain("for ZZ one season.");

    const late = await make();
    await db.serviceAgreement.update({ where: { id: chosen }, data: { status: "CANCELLED" } });
    expect(await late.making()).toMatchObject({ status: "FAILED", message: "The agreement chosen for this document was cancelled. Generate the document again and choose another." });
    expect((await late.stored()).content).not.toContain("ZZ Two years.");
  }, 60_000);

  // Join review, 28 Dec 2026: "Something changed in ...", or nothing at all when an answer was changed too.
  it("names its effective date when that changed elsewhere, by an edit or by its activation, also after an answer of one's own", async () => {
    const id = await template("ZZ UX TEST Dated", { type: "doc", content: [section("open", {}, line("From {{agreement.effectiveDate}} at {{custom.zz_bank}}.")), section("who", {}, COMPANIES)] });
    const chosen = await agreement(t.company.id, "DRAFT", "ZZ Dated");
    const seen = async (bank: string) => {
      const { documents } = await open(id, { own: { [t.company.id]: { [id]: { agreementId: chosen } } }, masterValues: { "custom.zz_bank": bank } });
      return { stamp: bank, one: { ...documents[0]!, made: documents[0]!.live, lost: false, aside: [] } };
    };
    let before = await seen("ZZ One");
    expect(documentView(before, await seen("ZZ One")).view).toBe("seen");
    expect(documentView(before, await seen("ZZ Two"))).toEqual({ view: "own", what: [] });
    for (const data of [{ activatedAt: new Date("2026-12-10T04:00:00Z") }, { effectiveDate: new Date("2027-01-01") }, { effectiveDate: new Date("2027-02-01") }]) {
      await db.serviceAgreement.update({ where: { id: chosen }, data });
      for (const bank of ["ZZ One", "ZZ Two"]) expect(documentView(before, await seen(bank))).toEqual({ view: "moved", what: ["Agreement effective date"] });
      before = await seen("ZZ One");
      // What goes back in at once for a blank is what the server puts there.
      const { live, agreed } = before.one;
      const { value, source, sourceNote } = live.state.fields["agreement.effectiveDate"]!;
      expect({ value: agreed["agreement.effectiveDate"]!.value, source: "agreement", sourceNote: agreed["agreement.effectiveDate"]!.sourceNote }).toEqual({ value, source, sourceNote });
    }
  }, 60_000);

  it("is said to have no text only when it has none, whatever else keeps its document from being made", async () => {
    // Each says what it holds, and whether there is any text.
    const contents = fc.constantFrom<{ json: object; html: string; text: boolean }>(
      { json: {}, html: "", text: false },
      { json: { type: "doc", content: [{ type: "paragraph" }] }, html: "", text: false },
      { json: {}, html: "<p>ZZ Older text</p>", text: true },
      { json: { type: "doc", content: [section("a", { use: "off" }, line("ZZ Off"))] }, html: "<p>ZZ Off</p>", text: true },
      { json: { type: "doc", content: [section("a", {}, line("ZZ Long ".repeat(500)), COMPANIES)] }, html: "<p>ZZ</p>", text: true },
      { json: { type: "doc", content: [section("a", {}, { type: "zzUnknown", content: [] }, line("ZZ Damaged"))] }, html: "<p>ZZ Damaged</p>", text: true },
      { json: { type: "doc", content: [section("a", {}, line("ZZ Good"))] }, html: "<p>ZZ Good</p>", text: true },
    );
    await fc.assert(
      fc.asyncProperty(contents, async ({ json, html, text }) => {
        const id = await template("ZZ UX TEST Any", json, html);
        const { documents, problems } = await open(id);
        const messages = problems.map((one) => one.message).join(" ");
        if (/has no text/.test(messages)) expect(text).toBe(false);
        // Whatever is not shown is explained.
        expect(documents.length > 0 || messages !== "").toBe(true);
      }),
      { numRuns: 25 },
    );
  }, 120_000);
});
