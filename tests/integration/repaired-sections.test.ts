// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { composeTemplate } from "@/server/templates/compose/compose-template";
import { getClauseWording } from "@/server/templates/compose/get-clause-wording";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { getPartial } from "@/server/templates/get-partial";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
import { markOldConversion } from "./helpers/mark-old-conversion";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const parts = (key: string) => "ZZ Dated this {{" + key + "}} day of {{" + key + "}}, {{" + key + "}}";
const OLD = parts("resolution.date");
const RIGHT = "ZZ Dated this 23 day of December, 2026";
const WHOLE = "ZZ Dated this 23 Dec 2026 day of 23 Dec 2026, 23 Dec 2026";
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([,.])/g, "$1");
const json = (node: TiptapNode) => node as unknown as Prisma.InputJsonObject;

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let s: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("repaired-sections");
  s = await makeScopeFixture("repaired-scopes");
}, 60_000);
afterAll(async () => {
  for (const one of [t, s]) if (one) await deleteTestWorkspace(db, one.workspaceId);
});

const template = async (name: string, ...content: TiptapNode[]) => (await createTemplate(t.ctx, { name: "ZZ UX TEST " + name, category: "LETTER", pageSize: "A4", contentJson: doc(...content) })).value;
const section = async (name: string, text: string) => {
  const made = await createPartial(t.ctx, { name, displayName: "ZZ UX TEST " + name, category: "OTHER", contentJson: doc(line(text)) });
  return db.templatePartial.findFirstOrThrow({ where: { workspaceId: t.workspaceId, name: made.kind === "done" ? made.value.name : name } });
};
// A section that "Make from sections" took out of a template, as an Oakportal before the repair kept it: with the mistake of its old conversion. A section written here was in the template before.
async function sharedFrom(converter: number) {
  const written = await section("zz-native-" + converter, "ZZ Written here");
  const from = await template("Source " + converter, line("{{> " + written.name + "}}"), line("ZZ " + converter));
  await markOldConversion(from.id, converter);
  await db.documentTemplate.update({ where: { id: from.id }, data: { contentJson: json(doc({ type: "oakSection", attrs: { id: "zz-dated", title: "ZZ UX TEST Dated " + converter, use: "required", rule: null, numbered: false, pageBreakBefore: false, repeat: null }, content: [line("{{> " + written.name + "}}"), line("ZZ words")] })) } });
  await composeTemplate(t.ctx, { name: "ZZ UX TEST Composed " + converter, picks: [{ templateId: from.id, version: 1, piece: 0, mode: "linked" }], answers: [] });
  const shared = await db.templatePartial.findFirstOrThrow({ where: { workspaceId: t.workspaceId, displayName: "ZZ UX TEST Dated " + converter } });
  await db.templatePartial.update({ where: { id: shared.id }, data: { contentJson: json(doc(line(OLD))) } });
  await db.templatePartialVersion.updateMany({ where: { partialId: shared.id }, data: { contentJson: json(doc(line(OLD))) } });
  return { shared, written };
}
async function make(templateId: string) {
  const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [templateId], companyIds: [t.company.id], masterValues: { "resolution.date": "2026-12-23" }, fillDefaults: true });
  expect(await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId })).toMatchObject({ status: "GENERATED" });
  const { documentId } = items[0]!;
  return { documentId, content: words((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content) };
}

describe("the dates of an old conversion inside a library section (integration)", () => {
  it("print right in a new document of any template, which is finalised without being opened first", async () => {
    const { shared, written } = await sharedFrom(2);
    const native = await template("Native", line("{{> " + shared.name + "}}"));
    const { documentId, content } = await make(native.id);
    expect(content).toContain(RIGHT);
    expect((await getEditableDocument(t.ctx, { documentId })).repaired).toBe(false);
    await finaliseGeneratedDocument(t.ctx, { documentId });
    // Its own page, and a copy taken into a template, say the same.
    for (const text of [(await getPartial(t.ctx, shared.id)).contentJson, await getClauseWording(t.ctx, shared.name)]) expect(JSON.stringify(text)).toContain('"date":"MMMM"');
    expect(JSON.stringify((await db.templatePartial.findUniqueOrThrow({ where: { id: shared.id } })).contentJson)).not.toContain("MMMM");

    // Regression: made with the mistake, and refused at once by Finalise as a draft nobody had opened.
    const old = await template("Old conversion", line("{{> " + shared.name + "}}"));
    await markOldConversion(old.id);
    const second = await make(old.id);
    expect(second.content).toContain(RIGHT);
    await finaliseGeneratedDocument(t.ctx, { documentId: second.documentId });

    // An older draft of the native template opens with it put right, and only then can it be finalised.
    const draft = await make(native.id);
    const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: draft.documentId } });
    const before = JSON.parse(JSON.stringify(row.contentJson).replace(/,?"marks":\[\{"type":"fieldLook"[^\]]*\]/g, "")) as TiptapNode;
    await db.generatedDocument.update({ where: { id: row.id }, data: { contentJson: json(before) } });
    const opened = await getEditableDocument(t.ctx, { documentId: row.id });
    expect(opened.repaired).toBe(true);
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: row.id })).rejects.toThrow(/^Open /);
    await saveLiveDocument(t.ctx, { documentId: row.id, revision: opened.revision, contentJson: opened.live!.doc, liveState: opened.live!.state });
    await finaliseGeneratedDocument(t.ctx, { documentId: row.id });

    // Three whole dates somebody wrote in a section here are meant, also beside a section of an old conversion, and then no draft is touched.
    await db.templatePartial.update({ where: { id: written.id }, data: { contentJson: json(doc(line(OLD))) } });
    const meant = await make((await template("Meant", line("{{> " + written.name + "}}"))).id);
    expect(meant.content).toContain(WHOLE);
    expect((await getEditableDocument(t.ctx, { documentId: meant.documentId })).repaired).toBe(false);
    await db.templatePartial.update({ where: { id: written.id }, data: { contentJson: json(doc(line("ZZ Written here"))) } });
  }, 90_000);

  it("stay whole in a section of a template a newer converter made", async () => {
    const { shared } = await sharedFrom(10);
    expect((await make((await template("Newer", line("{{> " + shared.name + "}}"))).id)).content).toContain(WHOLE);
  }, 60_000);
});

describe("the parts of a date in a scope of work (integration)", () => {
  // Regression: an agreement keeps a scope as HTML, which cannot say that a date prints as its day, month or year.
  it("print in the letter as the section says, for the agreed version, and as they were for a copy that says something else", async () => {
    const look = (date: string): TiptapNode => ({ type: "text", text: "{{service.startDate}}", marks: [{ type: "fieldLook", attrs: { date, letterCase: null, paragraphs: false } }] });
    const text = (value: string): TiptapNode => ({ type: "text", text: value });
    const { scope } = await s.written("ZZ Starts");
    const written = prepareTemplateWrite(doc({ type: "paragraph", content: [text("ZZ From this "), look("d"), text(" day of "), look("MMMM"), text(", "), look("yyyy")] }));
    const data = { content: written.content, contentJson: written.contentJson };
    await db.templatePartial.update({ where: { id: scope.id }, data });
    await db.templatePartialVersion.updateMany({ where: { partialId: scope.id }, data });
    const { id } = await s.agreement(scope.id, [written.content, "<p>ZZ Other words from {{service.startDate}}</p>"]);
    const { documents } = await s.open(id);
    const [first, second] = documents[0]!.live.state.agreement!.services.map(({ html }) => words(html).trim());
    expect(first).toBe("ZZ From this 1 day of December, 2026");
    expect(second).toBe("ZZ Other words from 1 Dec 2026");
  }, 60_000);
});
