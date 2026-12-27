// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveFieldKey } from "@/lib/live-doc/live-field-key";
import { openPoints } from "@/lib/live-doc/open-points";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { setField } from "@/lib/live-doc/set-field";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { leftBlankText } from "@/app/(staff)/documents/generate/_lib/left-blank-text";
import { loadItemFieldNames } from "@/server/generation/live/load-item-field-names";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { pickLiveSections } from "@/server/generation/live/sections/pick-live-sections";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { readStartedBatch } from "@/server/generation/signing/read-started-batch";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { prepareBatch } from "@/server/generation/setup/prepare-batch";
import { startGenerationBatchSchema } from "@/server/generation/schemas";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { saveSectionToLibrary } from "@/server/templates/library/save-section-to-library";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => makePdfBytes(["ZZ UX TEST"]) }));

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content }) as SectionNode;
const doc = (fields: FieldDefinition[], ...content: TiptapNode[]) => ({ type: "doc", attrs: { fields }, content });
const amount: FieldDefinition = { key: "zz_sum", label: "Sum lent", type: "currency", help: "ZZ from the loan letter" };
const typed = (live: LiveDocument, key: string, value: string): LiveDocument => ({ ...live, state: setField(live.state, { key, person: null }, { value, source: "person", sourceNote: null, idKey: null, at: new Date().toISOString(), byId: null }) });
const count = (text: string, words: string) => text.split(words).length - 1;
const TEXT = [section("one", {}, line("Lent {{zz_sum}} by {{zz_lender}}. {{zz_remark}}")), section("each", { repeat: "directors" }, line("{{director.name}} lends {{item.zz_part}}."))];
const FIELDS: FieldDefinition[] = [
  amount,
  { key: "zz_lender", label: "Lender", type: "text", usual: "ZZ Bank" },
  { key: "zz_remark", label: "Remark", type: "text", optional: true },
  { key: "item.zz_part", label: "Part of the loan", type: "currency" },
];

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
const make = async (name: string, contentJson: object) => (await createTemplate(t.ctx, { name: "ZZ UX TEST " + name, category: "RESOLUTION", pageSize: "A4", contentJson })).value.id;
const library = async (name: string, contentJson: object) => {
  const made = await createPartial(t.ctx, { name, displayName: "ZZ " + name, category: "OTHER", contentJson });
  if (made.kind !== "done") throw new Error("The section was not made.");
  return made.value;
};
beforeAll(async () => {
  t = await makeResolutionFixture("own-fields");
  for (const name of ["ZZ Tan Ah Kow", "ZZ Lim Bee Hoon"]) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name, isCurrent: true } });
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

describe("fields made in a template or a section (integration)", () => {
  it("are asked beside the document under their names, once or for each person, orange until filled", async () => {
    const page = makeSetupPage(t.ctx, t.company.id, await make("Loan", doc(FIELDS, ...TEXT)));
    await page.read();
    expect(page.company.problems).toEqual([]);
    const specs = Object.fromEntries(liveFieldSpecs(page.live.state).map((spec) => [spec.key, spec]));
    expect(specs.zz_sum).toMatchObject({ label: "Sum lent", type: "currency", help: "ZZ from the loan letter" });
    expect(page.live.state.fields.zz_lender!.value).toBe("ZZ Bank");
    // The one that may stay blank is no blank, and what is asked about each person is one for each.
    expect(findBlanks(page.live).map(liveFieldKey).sort()).toHaveLength(3);
    expect(findBlanks(page.live).filter(({ key }) => key === "item.zz_part")).toHaveLength(2);
    expect(JSON.stringify(openPoints(page.live))).not.toContain("Remark");
    expect(page.company.lists[0]!.fields).toEqual([expect.objectContaining({ key: "zz_part", label: "Part of the loan", type: "currency", required: false, needed: true })]);
  });

  it("keep a usual answer that was taken out for one document, and print what was typed", async () => {
    const page = makeSetupPage(t.ctx, t.company.id, await make("Usual", doc(FIELDS, ...TEXT)));
    await page.read();
    const put = (key: string, value: string) => page.edit(typed(page.live, key, value));
    put("zz_lender", "");
    put("zz_sum", "1,200.00");
    await page.reload();
    expect(page.live.state.fields.zz_lender!.value).toBe("");
    expect(page.live.state.fields.zz_sum!.value).toBe("1,200.00");
    put("zz_lender", "ZZ Lender");
    await page.reload();
    const { documentId } = await page.generate();
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(count(content, "ZZ Lender")).toBe(1);
    expect(count(content, "1,200.00")).toBe(1);
  });

  it("keep every answer of a draft when they are renamed, and a save changes nothing else", async () => {
    const id = await make("Rename", doc(FIELDS, ...TEXT));
    const page = makeSetupPage(t.ctx, t.company.id, id);
    await page.read();
    page.edit(typed(page.live, "zz_sum", "5.00"));
    page.keep();
    await updateTemplate(t.ctx, id, { name: "ZZ UX TEST Rename", category: "RESOLUTION", pageSize: "A4", contentJson: doc([{ ...amount, label: "Amount of the loan" }, ...FIELDS.slice(1)], ...TEXT) });
    page.state = { ...page.state, versions: {} };
    await page.read();
    expect(page.live.state.fields.zz_sum).toMatchObject({ label: "Amount of the loan", value: "5.00" });
    // A field that is gone from the text leaves nothing behind in the template.
    await updateTemplate(t.ctx, id, { name: "ZZ UX TEST Rename", category: "RESOLUTION", pageSize: "A4", contentJson: doc(FIELDS, section("one", {}, line("Lent {{zz_sum}}."))) });
    const now = await db.documentTemplate.findUniqueOrThrow({ where: { id } });
    expect(readDefinitions(now.contentJson)).toEqual([amount]);
    expect(JSON.stringify(now.placeholders)).not.toContain("Remark");
  });

  it("go to the library with their section, and come along into another template and into a document", async () => {
    const [one] = TEXT;
    const id = await make("Share", doc(FIELDS, ...TEXT));
    const shared = await saveSectionToLibrary(t.ctx, { templateId: id, section: one, fields: FIELDS });
    expect(readDefinitions((await db.templatePartial.findUniqueOrThrow({ where: { id: shared.id } })).contentJson).map(({ key }) => key)).toEqual(["zz_sum", "zz_lender", "zz_remark"]);
    const other = await make("Follows", doc([], section("in", {}, line("{{> " + shared.name + "}}"))));
    const page = makeSetupPage(t.ctx, t.company.id, other);
    await page.read();
    expect(page.live.state.fields.zz_sum).toMatchObject({ label: "Sum lent", type: "currency" });
    const plain = makeSetupPage(t.ctx, t.company.id, await make("Plain", doc([], section("p", {}, line("ZZ plain")))));
    await plain.read();
    await plain.add([{ id: "here-more", library: shared.name }], [...baseSectionIds(plain.live.state), "here-more"]);
    expect(plain.company.problems).toEqual([]);
    expect(plain.live.state.fields.zz_sum).toMatchObject({ label: "Sum lent", type: "currency", help: "ZZ from the loan letter" });
    expect(plain.live.state.fields.zz_lender!.value).toBe("ZZ Bank");
  });

  it("are never mixed with one of the same name for something else: not in a document, a template, or by a change of the library", async () => {
    const words = await library("zz-words", doc([{ key: "zz_sum", label: "Sum lent", type: "text" }], line("ZZ in words {{zz_sum}}")));
    const figures = await library("zz-figures", doc([amount], line("ZZ in figures {{zz_sum}}")));
    const page = makeSetupPage(t.ctx, t.company.id, await make("Meets", doc([amount], section("one", {}, line("{{zz_sum}}")))));
    await page.read();
    await page.add([{ id: "here-more", library: words.name }], [...baseSectionIds(page.live.state), "here-more"]).catch(() => undefined);
    expect(JSON.stringify(page.company.problems)).toContain("Sum lent");
    expect(page.live.state.fields.zz_sum!.type).toBe("currency");
    // Of a question about each person too, whichever list it is asked in.
    const part = (type: "currency" | "date"): FieldDefinition => ({ key: "item.zz_part", label: "Part", type });
    const dated = await library("zz-dated", doc([part("date")], line("{{director.name}} by {{item.zz_part}}")));
    await db.templatePartial.update({ where: { id: dated.id }, data: { settings: { repeat: "directors", numbered: false, use: "on" } } });
    const each = makeSetupPage(t.ctx, t.company.id, await make("Each meets", doc([part("currency")], section("each", { repeat: "directors" }, line("{{item.zz_part}}")))));
    await each.read();
    await each.add([{ id: "here-more", library: dated.name, once: true }], ["each", "here-more"]).catch(() => undefined);
    expect(JSON.stringify(each.company.problems)).toContain("“Part” as Date");
    expect(baseSectionIds(each.live.state)).toEqual(["each"]);
    each.state = { ...each.state, own: {} };
    await each.read();
    const { documentId } = await each.generate();
    await expect(pickLiveSections(t.ctx, { documentId, added: [{ id: "here-more", library: dated.name, once: true }] })).rejects.toThrow("“Part” as Date");
    const both = [section("a", {}, line("{{> zz-words}}")), section("b", {}, line("{{> zz-figures}}"))];
    await expect(make("Both", doc([], ...both))).rejects.toThrow("Sum lent");
    // Once the template says which, it can be saved.
    await make("Said", doc([amount], ...both));
    const plain = await library("zz-later", doc([], line("ZZ {{zz_sum}}")));
    await make("Later", doc([], section("a", {}, line("{{> zz-later}}")), section("b", {}, line("{{> zz-figures}}"))));
    await expect(updatePartial(t.ctx, plain.id, { name: plain.name, displayName: plain.displayName, category: "OTHER", contentJson: doc([{ key: "zz_sum", label: "Sum lent", type: "date" }], line("ZZ {{zz_sum}}")) })).rejects.toThrow("ZZ UX TEST Later");
    expect((await db.templatePartial.findUniqueOrThrow({ where: { id: figures.id } })).version).toBe(1);
  });

  it("of two templates of one batch each stay what they are", async () => {
    const [one, two] = [await make("Money", doc([amount], section("a", {}, line("{{zz_sum}}")))), await make("Words", doc([{ key: "zz_sum", label: "Sum lent", type: "textarea" }], section("a", {}, line("{{zz_sum}}"))))];
    const args = (own: object) => startGenerationBatchSchema.parse({ templateIds: [one, two], companyIds: [t.company.id], masterValues: {}, own: { [t.company.id]: own } });
    await expect(prepareBatch(t.ctx, args({ [two]: { masterValues: { zz_sum: "as agreed" } } }))).resolves.toBeDefined();
    await expect(prepareBatch(t.ctx, args({ [one]: { masterValues: { zz_sum: "as agreed" } } }))).rejects.toThrow("Sum lent");
  });

  it("start each document of a batch with the usual answer of its own template, and never with another's", async () => {
    const lender = (usual?: string): FieldDefinition => ({ key: "zz_lender", label: "Lender", type: "text", ...(usual ? { usual } : {}) });
    const ids: string[] = [];
    for (const usual of ["ZZ Bank", "ZZ Aunt", undefined]) ids.push(await make("Lender " + usual, doc([lender(usual)], section("a", {}, line("From {{zz_lender}}.")))));
    const batch = { templateIds: ids, companyIds: [t.company.id], masterValues: {}, own: {} };
    const values = async (own: object) => (await openSetupDocuments(t.ctx, { ...batch, companyIds: undefined, companyId: t.company.id, open: ids, own: { [t.company.id]: own } })).documents.map(({ live }) => live.state.fields.zz_lender!.value);
    expect(await values({})).toEqual(["ZZ Bank", "ZZ Aunt", ""]);
    // Taken out for one, typed for another: the third is not touched.
    expect(await values({ [ids[0]!]: { masterValues: { zz_lender: "" } }, [ids[2]!]: { masterValues: { zz_lender: "ZZ Me" } } })).toEqual(["", "ZZ Aunt", "ZZ Me"]);
    const { batchId, items } = await startGenerationBatch(t.ctx, startGenerationBatchSchema.parse(batch));
    const printed: string[] = [];
    for (const { itemId, documentId } of items) {
      await generateBatchItem(t.ctx, { batchId, itemId });
      printed.push((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content);
    }
    expect(printed.map((html) => [count(html, "ZZ Bank"), count(html, "ZZ Aunt")])).toEqual([[1, 0], [0, 1], [0, 0]]);
    // The same batch asked for again is known by its answers.
    expect((await readStartedBatch(t.ctx, batchId, batch))?.items).toHaveLength(3);
  });

  it("that may stay blank are told by the name they have, with the document and right after it was made", async () => {
    const part: FieldDefinition = { key: "item.zz_part", label: "Shares given up", type: "number", optional: true };
    const page = makeSetupPage(t.ctx, t.company.id, await make("Told", doc([part], section("each", { repeat: "directors" }, line("{{director.name}} {{item.zz_part}}")))));
    await page.read();
    const { result, documentId } = await page.generate();
    if (result.status !== "GENERATED") throw new Error("not made");
    const { document } = await getGeneratedDocument(t.ctx, { documentId });
    const item = await db.documentGenerationBatchItem.findFirstOrThrow({ where: { generatedDocumentId: documentId } });
    for (const [keys, names] of [[document.leftBlank, document.leftBlankNames], [result.blank, await loadItemFieldNames(t.ctx, item.id, result.blank)]] as const) expect(leftBlankText(keys, names)).toBe("Shares given up");
  });

  it("take a key every object has by itself for a question like any other", async () => {
    const page = makeSetupPage(t.ctx, t.company.id, await make("Typed", { type: "doc", content: [section("a", {}, line("{{constructor}}, {{toString}}, {{valueOf}}.")), section("each", { repeat: "directors" }, line("{{item.constructor}}"))] }));
    await page.read();
    expect(["constructor", "toString", "valueOf"].map((key) => page.live.state.fields[key]!.value)).toEqual(["", "", ""]);
    page.edit(typed(page.live, "constructor", "ZZ Built"));
    await page.reload();
    const { result, documentId } = await page.generate();
    expect(result).toMatchObject({ status: "GENERATED", missing: expect.arrayContaining(["toString", "valueOf", "item.constructor"]) });
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect([count(content, "ZZ Built"), count(content, "native code")]).toEqual([1, 0]);
  });

  it.each([["person", "text"], ["text", "person"]] as const)("ask for a %s in one document and a %s in another under one key", async (...types) => {
    const ids: string[] = [];
    for (const type of types) ids.push(await make("Kind " + types.join() + type, doc([{ key: "zz_who", label: "Who", type, ...(type === "person" ? { options: ["secretaries"] } : {}) }], section("a", {}, line("By {{zz_who}}.")))));
    if ((await db.companyOfficer.count({ where: { companyId: t.company.id, role: "SECRETARY" } })) === 0) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "SECRETARY", name: "ZZ Ong Cat", isCurrent: true } });
    const opened = await openSetupDocuments(t.ctx, { templateIds: ids, companyId: t.company.id, open: ids, masterValues: {}, own: {} });
    // Only the one that asks for a person starts with the only secretary there is.
    expect(opened.documents.map(({ live, specs }) => [live.state.fields.zz_who!.type, live.state.fields.zz_who!.value, specs.find(({ key }) => key === "zz_who")!.type])).toEqual(types.map((type) => [type, type === "person" ? "ZZ Ong Cat" : "", type]));
    expect(opened.source?.people.length).toBeGreaterThan(0);
  });
});
