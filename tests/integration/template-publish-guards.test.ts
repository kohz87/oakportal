// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { automationsLosingResolutions } from "@/server/templates/automations-losing-resolutions";
import { refreshSectionWordings } from "@/server/templates/library/refresh-section-wordings";
import { templateAsSections } from "@/server/templates/template-as-sections";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
async function fixture(label: string) {
  const t = await makeResolutionFixture(label);
  workspaces.push(t.workspaceId);
  const read = (id = t.template.id) => db.documentTemplate.findUniqueOrThrow({ where: { id } });
  const details = { name: "ZZ UX TEST Renamed", category: "RESOLUTION", pageSize: "A4" };
  const publish = async (contentJson: TiptapNode | undefined, id = t.template.id) => updateTemplate(t.ctx, id, { ...details, contentJson }, (await read(id)).version, { allSections: true });
  const older = (content: string) => db.documentTemplate.create({ data: { workspaceId: t.workspaceId, name: "ZZ UX TEST Older", category: "LETTER", content, contentJson: Prisma.DbNull, placeholders: ["client_name"], createdById: t.userId, isActive: true } });
  return { ...t, read, publish, older };
}
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const EMPTY = doc({ type: "paragraph" });

describe("a template whose text was only stored as HTML (integration)", () => {
  it("is one section with its words on its page, and publishing that keeps them", async () => {
    const t = await fixture("guard-html");
    const { id, contentJson, content } = await t.older("<h2>ZZ Letter</h2><p>Dear {{client_name}}</p>");
    const { doc: made, kept, notes } = await templateAsSections(t.ctx, { id, contentJson, content, resolutionPreset: null });
    expect(listSections(made).map(({ attrs }) => attrs.title)).toEqual(["Main text"]);
    expect(kept).toBeNull();
    expect(notes.join(" ")).toContain("Its text was from before the editor and is one section now");
    await t.publish(made, id);
    expect((await t.read(id)).content).toContain("Dear {{client_name}}");
  });

  it("keeps its words when only its details are saved, by the page or by anyone else", async () => {
    const t = await fixture("guard-details");
    const { id, content } = await t.older("<p>Dear {{client_name}}</p>");
    await t.publish(undefined, id);
    expect(await t.read(id)).toMatchObject({ name: "ZZ UX TEST Renamed", content, contentJson: null, placeholders: ["client_name"], version: 2 });
    await updateTemplate(t.ctx, id, { name: "ZZ UX TEST Again", category: "LETTER", pageSize: "A4" });
    expect((await t.read(id)).content).toBe(content);
  });

  it("with something the editor can't hold is shown as it is and refuses another text", async () => {
    const t = await fixture("guard-picture");
    const { id, content, contentJson } = await t.older('<p>ZZ words <img src="data:image/png;base64,iVBORw0KGgo="></p>');
    expect(await templateAsSections(t.ctx, { id, content, contentJson, resolutionPreset: null })).toMatchObject({ kept: content });
    await expect(t.publish(doc(section("a", [line("ZZ other")])), id)).rejects.toThrow("holds something that can't be edited here");
    expect((await t.read(id)).content).toBe(content);
  });

  it("is never replaced by an empty editor, and neither is any other text", async () => {
    const t = await fixture("guard-empty");
    const { id, content } = await t.older("<p>ZZ words</p>");
    await expect(t.publish(EMPTY, id)).rejects.toThrow("has no words");
    expect((await t.read(id)).content).toBe(content);
    await expect(updateTemplate(t.ctx, t.template.id, { name: "ZZ", category: "RESOLUTION", pageSize: "A4", contentJson: EMPTY })).rejects.toThrow("has no words");
    expect((await t.read()).version).toBe(t.template.version);
  });
});

describe("publishing sections without their words (integration)", () => {
  it("is refused with their names while they are switched on, however deep the gap is", async () => {
    const t = await fixture("guard-gone");
    await t.clause("zz-blank", "", " ");
    await db.templatePartial.updateMany({ where: { workspaceId: t.workspaceId, name: "zz-blank" }, data: { contentJson: EMPTY as object } });
    await t.clause("zz-outer", "", "{{> zz-lost}}");
    await db.templatePartial.update({ where: { id: t.office.id }, data: { deletedAt: new Date() } });
    const linked = (name: string, attrs: Partial<SectionAttrs> = {}) => section(name, [line("HEADING"), line("{{> " + name + "}}")], attrs);
    const text = (...more: TiptapNode[]) => doc(section("a", [line("ZZ words")]), ...more);
    await expect(t.publish(text(linked("zz-office")))).rejects.toThrow("“ZZ zz-office”");
    await expect(t.publish(text(linked("zz-outer", { use: "required" })))).rejects.toThrow("“ZZ zz-outer”");
    await expect(t.publish(text(linked("zz-blank"), section("mine", [{ type: "paragraph" }])))).rejects.toThrow("“ZZ zz-blank” and “ZZ mine”");
    expect((await t.read()).version).toBe(t.template.version);
    // Off, nobody prints it.
    await t.publish(text(linked("zz-office", { use: "off" }), linked("zz-bank")));
    expect((await t.read()).version).toBe(t.template.version + 1);
  });

  it("an empty line that stood between two sections stays one, now and at the next publish", async () => {
    const t = await fixture("guard-line");
    const spaced = doc(section("a", [line("ZZ one")]), { type: "paragraph" }, section("b", [line("ZZ two")]));
    const { value } = await updateTemplate(t.ctx, t.template.id, { name: "ZZ", category: "LETTER", pageSize: "A4", contentJson: spaced });
    const { doc: made } = await templateAsSections(t.ctx, value);
    expect(listSections(made).map(({ attrs }) => attrs.title)).toEqual(["ZZ a", "Empty line", "ZZ b"]);
    await t.publish(made);
    await t.publish(made);
  });

  it("of a preset are named on the page of the template, with what is off", async () => {
    const t = await fixture("guard-notes");
    await db.templatePartial.update({ where: { id: t.office.id }, data: { deletedAt: new Date() } });
    const items = [{ ...t.preset.sections[0]!, on: false as const }, t.preset.sections[1]!];
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { resolutionPreset: { subject: "", sections: items } as object } });
    const { notes, doc: made } = await templateAsSections(t.ctx, await t.read());
    expect(notes).toEqual([
      "Its 2 resolutions are sections now.",
      "Off, as before: OPENING OF BANK ACCOUNT.",
      "No longer in the library: CHANGE OF OFFICE. Switch it off, remove it or write its words here before you publish.",
    ]);
    await expect(t.publish(made)).rejects.toThrow("“CHANGE OF OFFICE”");
    expect((await templateAsSections(t.ctx, { ...(await t.read()), contentJson: made, resolutionPreset: null })).notes).toEqual([]);
  });
});

describe("the library's wording of now (integration)", () => {
  it("is read by name, without what is gone; somebody who may not read the library gets only what the stored template follows", async () => {
    const t = await fixture("guard-refresh");
    await t.clause("zz-private", "", "ZZ PRIVATE");
    const read = async (...names: string[]) => Object.keys(await refreshSectionWordings({ ...t.ctx }, t.template.id, names)).sort();
    expect(await read("zz-bank", "zz-private", "zz-never")).toEqual(["zz-bank", "zz-private"]);
    await db.templatePartial.update({ where: { id: t.office.id }, data: { deletedAt: new Date() } });
    expect(await read("zz-bank", "zz-office")).toEqual(["zz-bank"]);
    await db.rolePermission.deleteMany({ where: { role: { workspaceId: t.workspaceId }, resource: "partials", action: "READ" } });
    expect(await read("zz-bank", "zz-private")).toEqual(["zz-bank"]);
    const other = await fixture("guard-refresh-other");
    await expect(refreshSectionWordings(other.ctx, t.template.id, ["zz-bank"])).rejects.toThrow("Template not found");
  });
});

describe("a missing section and a made document (integration)", () => {
  it("a published template that names a section gone since is refused by name before anything is made", async () => {
    const t = await fixture("guard-join");
    const { doc: made } = await templateAsSections(t.ctx, await t.read());
    await t.publish(made);
    await db.templatePartial.update({ where: { id: t.office.id }, data: { deletedAt: new Date() } });
    await expect(startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], fillDefaults: true, masterValues: { "resolution.date": "2026-12-26" } })).rejects.toThrow("ZZ zz-office");
    expect(await db.generatedDocument.count({ where: { workspaceId: t.workspaceId } })).toBe(0);
  });

  // Regression: a section moved from Oakcloud, whose name has capitals, printed as its code.
  it("a section named with capitals prints its words; a link that can't print is refused with its name, at Publish and for a template that has it already", async () => {
    const t = await fixture("guard-code");
    await t.clause("ZZ_Bank_Terms", "", "ZZ capital words");
    const values = { templateIds: [t.template.id], companyIds: [t.company.id], fillDefaults: true, masterValues: { "resolution.date": "2026-12-26" } };
    await t.publish(doc(section("a", [line("{{> ZZ_Bank_Terms}}")])));
    const { batchId, items } = await startGenerationBatch(t.ctx, values);
    await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } });
    expect(content).toContain("ZZ capital words");
    expect(content).not.toMatch(/\{\{|&gt;/);
    const stray = doc(section("a", [line("ZZ see {{> ZZ_Bank_Terms}} here")]));
    await expect(t.publish(stray)).rejects.toThrow("“ZZ_Bank_Terms” can't print where it stands in “ZZ a”");
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: stray as Prisma.InputJsonValue } });
    const before = await db.generatedDocument.count({ where: { workspaceId: t.workspaceId } });
    await expect(startGenerationBatch(t.ctx, values)).rejects.toThrow("ZZ_Bank_Terms");
    expect(await db.generatedDocument.count({ where: { workspaceId: t.workspaceId } })).toBe(before);
  });

  it("a document that says a section is missing can't be finalised, also with a mark inside the notice", async () => {
    const t = await fixture("guard-notice");
    const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], fillDefaults: true, masterValues: { "resolution.date": "2026-12-26" } });
    await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
    const where = { id: items[0]!.documentId };
    const { title } = await db.generatedDocument.findUniqueOrThrow({ where });
    for (const notice of ["[missing partial: zz-office]", "[missing <b>partial</b>: zz-office]"]) {
      await db.generatedDocument.update({ where, data: { content: "<p>ZZ</p><p>" + notice + "</p>" } });
      await expect(finaliseGeneratedDocument(t.ctx, { documentId: where.id })).rejects.toThrow("“ZZ zz-office” was missing when " + title + " was made");
    }
  });
});

describe("automations that give resolutions to a template (integration)", () => {
  it("are named when its text would have no place for them, only those that are on", async () => {
    const t = await fixture("guard-automation");
    const add = async (name: string, status: "ENABLED" | "PAUSED", values: Record<string, string>) => {
      const automation = await makeAutomation({ workspaceId: t.workspaceId, ownerId: t.userId, trigger: "COMPANY_CREATED" });
      await db.automation.update({ where: { id: automation.id }, data: { name, status } });
      await db.automationStep.create({ data: { workspaceId: t.workspaceId, automationId: automation.id, position: 7, actionType: "PREPARE_DOCUMENT", config: { templateIds: [t.template.id], values } } });
    };
    await add("ZZ UX TEST On", "ENABLED", { "resolution.items": "answer:items" });
    await add("ZZ UX TEST Off", "PAUSED", { "resolution.items": "answer:items" });
    await add("ZZ UX TEST Own", "ENABLED", { "resolution.date": "today" });
    const { doc: made } = await templateAsSections(t.ctx, await t.read());
    expect(await automationsLosingResolutions(t.ctx, t.template.id, made)).toEqual(["“ZZ UX TEST On”"]);
    // Its place is still there.
    expect(await automationsLosingResolutions(t.ctx, t.template.id, t.template.contentJson as TiptapNode)).toEqual([]);
    // It has none already: nothing breaks by this publish.
    await t.publish(made);
    expect(await automationsLosingResolutions(t.ctx, t.template.id, made)).toEqual([]);
  });
});
