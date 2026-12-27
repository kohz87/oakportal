// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateAgentDocument } from "@/server/generation/generate-agent-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { newerTemplateHelps } from "@/server/generation/sections/newer-template-helps";
import { renewBatchItem } from "@/server/generation/sections/renew-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { textStops } from "@/server/generation/text-stops";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const STRAY = "ZZ see {{> zz-inner}} here";

async function fixture(label: string) {
  const t = await makeResolutionFixture(label);
  workspaces.push(t.workspaceId);
  const id = t.template.id;
  const version = async () => (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).version;
  const publish = async (contentJson: TiptapNode) => (await updateTemplate(t.ctx, id, { name: "ZZ UX TEST Letter", category: "RESOLUTION", pageSize: "A4", contentJson }, await version(), { allSections: true })).value.version;
  // As it was stored before a link that can't print was refused.
  const old = async (contentJson: TiptapNode) => {
    await db.documentTemplate.update({ where: { id }, data: { contentJson: contentJson as Prisma.InputJsonValue, resolutionPreset: Prisma.DbNull } });
    await db.documentTemplateVersion.updateMany({ where: { templateId: id, version: await version() }, data: { contentJson: contentJson as Prisma.InputJsonValue, resolutionPreset: Prisma.DbNull } });
  };
  const values = (more: Record<string, string> = {}) => ({ templateIds: [id], companyIds: [t.company.id], fillDefaults: true, masterValues: { "resolution.date": "2026-12-26", ...more } });
  const start = async (more: Record<string, unknown> = {}) => {
    const { batchId, items } = await startGenerationBatch(t.ctx, { ...values(), ...more });
    return { batchId, itemId: items[0]!.itemId, documentId: items[0]!.documentId };
  };
  const content = async (documentId: string) => (await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content;
  return { ...t, id, version, publish, old, values, start, content };
}

describe("the code of a section in a made draft (integration)", () => {
  // Regression: a draft made before the code was refused was finalised, and its paper said {{> ZZ_Bank_Terms}}.
  it("keeps it from being finalised, names the section and says where it stands; a finalised one is left alone", async () => {
    const t = await fixture("links-draft");
    await t.clause("ZZ_Bank_Terms", "", "ZZ capital words");
    await t.publish(doc(section("a", [line("ZZ words")])));
    const { documentId, ...ref } = await t.start();
    await generateBatchItem(t.ctx, ref);
    for (const code of ["{{&gt; ZZ_Bank_Terms}}", "{{&gt; ZZ_<strong>Bank</strong>_Terms}}", "{<em>{&gt;</em> ZZ_Bank_Terms }}", "{\u{2060}{&gt; ZZ_Bank_Terms}}"]) {
      const kept = "<p>ZZ before the bank</p><p>" + code + "</p>";
      const row = await db.generatedDocument.update({ where: { id: documentId }, data: { content: kept } });
      await expect(finaliseGeneratedDocument(t.ctx, { documentId })).rejects.toThrow(/“ZZ ZZ_Bank_Terms” was not printed when .* its text says “.*ZZ_Bank_Terms ?}}” after “ZZ before the bank”\. Write the wording in its place/);
      expect(await textStops(t.ctx, row)).toHaveLength(1);
      expect(await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).toMatchObject({ status: "DRAFT", content: kept });
    }
  });
});

describe("a link that can't print in a section of the library (integration)", () => {
  // Regression: the message sent people to the template, which does not hold the link at all.
  it("is said with the section that holds it, at Publish and at Generate; published again there, everything goes on", async () => {
    const t = await fixture("links-library");
    await t.clause("zz-inner", "", "inner words");
    const outer = await t.clause("zz-outer", "", "outer words");
    await t.publish(doc(section("a", [line("ZZ words")])));
    await db.templatePartial.update({ where: { id: outer.id }, data: { contentJson: doc(line(STRAY)) as object } });
    const linked = doc(section("a", [line("ZZ words"), line("{{> zz-outer}}")]));
    const where = "in the library's section “ZZ zz-outer”, “ZZ zz-inner” stands where no section can print. Open “ZZ zz-outer” in Setup › Templates › Sections";
    await expect(t.publish(linked)).rejects.toThrow("This template can't be published: " + where);
    await t.old(linked);
    await expect(t.start()).rejects.toThrow("cannot be made: " + where);
    const input = { name: "zz-outer", displayName: "ZZ zz-outer", category: "RESOLUTION" };
    await expect(updatePartial(t.ctx, outer.id, input)).rejects.toThrow("“zz-inner” can't print where it stands");
    await updatePartial(t.ctx, outer.id, { ...input, contentJson: doc(line("ZZ see"), line("{{> zz-inner}}")) });
    await t.publish(linked);
    const { documentId, ...ref } = await t.start();
    await generateBatchItem(t.ctx, ref);
    expect(await t.content(documentId)).toContain("inner words");
  });
});

describe("a section that is off with a link that can't print (integration)", () => {
  it("stops neither Publish nor Generate; switched on in the template or for a document it is checked", async () => {
    const t = await fixture("links-off");
    await t.clause("zz-inner", "", "inner words");
    const withSpare = (attrs: Partial<SectionAttrs>) => doc(section("a", [line("ZZ words")]), section("spare", [line(STRAY)], attrs));
    await t.publish(withSpare({ use: "off" }));
    const { documentId, ...ref } = await t.start();
    await generateBatchItem(t.ctx, ref);
    expect(await t.content(documentId)).toContain("ZZ words");
    expect(await t.content(documentId)).not.toMatch(/ZZ see|zz-inner/);
    for (const attrs of [{ use: "on" }, { use: "required" }, { use: "off", rule: { field: "company.name", op: "truthy" } }] as const) await expect(t.publish(withSpare(attrs))).rejects.toThrow("“zz-inner” can't print where it stands in “ZZ spare”");
    const ticked = (on: boolean) => ({ sections: { batch: {}, companies: { [t.company.id]: { [t.id]: { spare: on } } } } });
    await expect(t.start(ticked(true))).rejects.toThrow("“ZZ zz-inner” stands among other words");
    await expect(t.start(ticked(false))).resolves.toBeTruthy();
  });
});

describe("a link typed as a resolution (integration)", () => {
  // Regression: it printed as {{> zz-bank}}, with a mark between its braces that hid it from every check.
  it("is refused where the text is given, for a person, an agent and an automation, with the way on", async () => {
    const t = await fixture("links-typed");
    for (const text of ["## ONE\n{{> zz-bank}}", "## ONE\nZZ see {{> zz-bank}} here", "## {{> zz-bank}}\nZZ words", "{{>zz-bank}}"]) {
      await expect(startGenerationBatch(t.ctx, t.values({ "resolution.items": text }))).rejects.toThrow(/“{{> ?zz-bank}}”, which would print as it stands\. Take it out, and add the section from the library instead\./);
      await expect(generateAgentDocument(t.ctx, { templateId: t.id, companyId: t.company.id, answers: { "resolution.date": "2026-12-26", "resolution.items": text } })).rejects.toThrow("add the section from the library instead");
    }
    expect(await db.generatedDocument.count({ where: { workspaceId: t.workspaceId } })).toBe(0);
    await expect(startGenerationBatch(t.ctx, t.values({ "resolution.items": "## ONE\nZZ a {{field}} stays text" }))).resolves.toBeTruthy();
    const { problems } = await openSetupDocuments(t.ctx, { templateIds: [t.id], companyId: t.company.id, open: [t.id], masterValues: { "resolution.items": "## ONE\n{{> zz-bank}}" } });
    expect(problems.filter(({ message }) => message.includes("zz-bank"))).toHaveLength(1);
  });

});

describe("a code typed as the answer to a question (integration)", () => {
  const CODES = ["use {{> zz-bank}} here", "[missing section: annex B]"];

  // Regression: it was made without a word, and finalising then said to make the document again, which gave the same.
  it("is refused where it is given, by its question, for a person, an agent and in a made draft", async () => {
    const t = await fixture("links-answer");
    await t.publish(doc(section("a", [line("ZZ bank: {{custom.bankName}}"), line("{{company.name}}")])));
    const own = (answers: object) => ({ masterValues: { "custom.bankName": "ZZ Bank" }, own: { [t.company.id]: { [t.id]: answers } } });
    for (const code of CODES) {
      const said = "would print as it stands. Write the words you want instead.";
      await expect(t.start({ masterValues: { "custom.bankName": code } })).rejects.toThrow(said);
      await expect(t.start(own({ masterValues: { "custom.bankName": code } }))).rejects.toThrow(said);
      await expect(t.start(own({ companyAnswers: { "company.name": { text: code } } }))).rejects.toThrow(said);
      await expect(generateAgentDocument(t.ctx, { templateId: t.id, companyId: t.company.id, answers: { "custom.bankName": code } })).rejects.toThrow(said);
    }
    expect(await db.generatedDocument.count({ where: { workspaceId: t.workspaceId } })).toBe(0);

    const { documentId, ...ref } = await t.start({ masterValues: { "custom.bankName": "ZZ Bank" } });
    await generateBatchItem(t.ctx, ref);
    const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    const save = (value: string) => saveLiveDocument(t.ctx, { documentId, revision: row.revision, contentJson: row.contentJson, liveState: withAnswer(row.liveState, value) });
    for (const code of CODES) await expect(save(code)).rejects.toThrow(/would print as it stands/);
    await expect(save("ZZ Other bank")).resolves.toBeTruthy();
  });

  it("in an older draft is named by its question, not as a section, until that answer is changed", async () => {
    const t = await fixture("links-older");
    await t.publish(doc(section("a", [line("ZZ bank: {{custom.bankName}}")])));
    const { documentId, ...ref } = await t.start({ masterValues: { "custom.bankName": "ZZ Bank" } });
    await generateBatchItem(t.ctx, ref);
    for (const code of CODES) {
      const made = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
      const older = await db.generatedDocument.update({ where: { id: documentId }, data: { liveState: withAnswer(made.liveState, code) as object, content: "<p>ZZ bank: " + code.replace(">", "&gt;") + "</p>" } });
      const { label } = (made.liveState as LiveDocument["state"]).fields["custom.bankName"]!;
      const [stop, ...more] = await textStops(t.ctx, older);
      expect(more).toEqual([]);
      expect(stop).toContain("The answer to “" + label + "” in " + older.title + " says “");
      expect(stop).toContain("Change it in the answer.");
      await expect(finaliseGeneratedDocument(t.ctx, { documentId })).rejects.toThrow("Change it in the answer.");
      await saveLiveDocument(t.ctx, { documentId, revision: older.revision, contentJson: older.contentJson, liveState: withAnswer(older.liveState, "ZZ Bank") });
      expect(await textStops(t.ctx, await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } }))).toEqual([]);
    }
  });
});

// The values of a made document with another bank.
function withAnswer(state: unknown, value: string) {
  const { fields, ...rest } = state as LiveDocument["state"];
  return { ...rest, fields: { ...fields, "custom.bankName": { ...fields["custom.bankName"]!, value, source: "person" } } };
}

describe("a batch whose template can't be made from the text it was started with (integration)", () => {
  const RIGHT = doc(section("a", [line("ZZ see"), line("{{> zz-inner}}"), line("ZZ bank: {{custom.bankName}}")]), section("b", [line("ZZ second")]));
  const begun = async (label: string) => {
    const t = await fixture(label);
    await t.clause("zz-inner", "", "inner words");
    await t.publish(doc(section("a", [line("ZZ words {{custom.bankName}}")]), section("b", [line("ZZ second")])));
    const sections = { batch: {}, companies: { [t.company.id]: { [t.id]: { b: false } } } };
    const ref = await t.start({ sections, masterValues: { "custom.bankName": "ZZ Shared bank" }, own: { [t.company.id]: { [t.id]: { masterValues: { "custom.bankName": "ZZ Own bank" } } } } });
    await t.old(doc(section("a", [line(STRAY), line("{{custom.bankName}}")]), section("b", [line("ZZ second")])));
    return { t, ref, sections };
  };

  // Regression: the person put the template right, and the batch was refused for its old text for ever.
  it("offers its template as it is now once that can be made, and keeps the answers and the switches", async () => {
    const { t, ref, sections } = await begun("links-batch");
    const { documentId, ...item } = ref;
    await expect(generateBatchItem(t.ctx, item)).rejects.toThrow("cannot be made");
    expect(await newerTemplateHelps(t.ctx, item)).toBeNull();
    await expect(renewBatchItem(t.ctx, item)).rejects.toThrow("cannot be made");
    const version = await t.publish(RIGHT);
    await expect(generateBatchItem(t.ctx, item)).rejects.toThrow("cannot be made");
    expect(await newerTemplateHelps(t.ctx, item)).toBe(version);
    await renewBatchItem(t.ctx, { ...item, answers: { ...t.values(), sections, templateVersions: { [t.id]: version }, own: { [t.company.id]: { [t.id]: { masterValues: { "custom.bankName": "ZZ Own bank" } } } } } });
    expect(await newerTemplateHelps(t.ctx, item)).toBeNull();
    expect((await generateBatchItem(t.ctx, item)).status).toBe("GENERATED");
    const content = await t.content(documentId);
    for (const words of ["inner words", "ZZ bank: ", "ZZ Own bank"]) expect(content).toContain(words);
    expect(content).not.toContain("ZZ second");
    expect(await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).toMatchObject({ templateVersion: version, status: "DRAFT" });
    // Made is made: neither offered nor taken again.
    await t.publish(doc(section("a", [line("ZZ other")])));
    expect(await newerTemplateHelps(t.ctx, item)).toBeNull();
    await expect(renewBatchItem(t.ctx, item)).rejects.toThrow("meanwhile");
  });

  it("without a page, for an automation or a letter, goes by the values the batch was started with", async () => {
    const { t, ref } = await begun("links-plain");
    const { documentId, ...item } = ref;
    await t.publish(RIGHT);
    await renewBatchItem(t.ctx, item);
    await generateBatchItem(t.ctx, item);
    expect(await t.content(documentId)).toContain("ZZ Shared bank");
  });

  it("does not offer a newer text for a batch that can be made as it is, and only the person who started it changes its answers", async () => {
    const t = await fixture("links-fine");
    await t.publish(doc(section("a", [line("ZZ words")])));
    const { batchId, itemId } = await t.start();
    const item = { batchId, itemId };
    await t.publish(doc(section("a", [line("ZZ newer words")])));
    expect(await newerTemplateHelps(t.ctx, item)).toBeNull();
    await db.documentGenerationBatch.update({ where: { id: item.batchId }, data: { createdById: (await db.user.create({ data: { email: "zz-other-" + t.workspaceId + "@example.test", name: "ZZ Other" } })).id } });
    await expect(renewBatchItem(t.ctx, { ...item, answers: t.values() })).rejects.toThrow("not found");
  });
});
