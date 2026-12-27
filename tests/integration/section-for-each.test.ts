// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { arrangePeople } from "@/lib/live-doc/people/arrange-people";
import { peopleOrder } from "@/lib/live-doc/people/people-order";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import { switchLiveSection } from "@/lib/live-doc/sections/switch-live-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { createTemplate } from "@/server/templates/create-template";
import { saveSectionToLibrary } from "@/server/templates/library/save-section-to-library";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => makePdfBytes(["ZZ UX TEST"]) }));

const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: object[]) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content }) as SectionNode;
const count = (text: string, words: string) => text.split(words).length - 1;

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
beforeAll(async () => {
  t = await makeResolutionFixture("for-each");
  for (const name of ["ZZ Tan Ah Kow", "ZZ Lim Bee Hoon"]) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name, isCurrent: true } });
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

describe("a numbered section that repeats for each person (integration)", () => {
  it("is one row of a document that adds it, with its heading once and its words for each", async () => {
    const each = await t.clause("zz-each", "ZZ CONSENT TO ACT", "I, {{director.name}}, consent.");
    await db.templatePartial.update({ where: { id: each.id }, data: { settings: { repeat: "directors", numbered: true, use: "on" } } });
    const templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Each", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [section("open", {}, line("ZZ opening"))] } })).value.id;
    const page = makeSetupPage(t.ctx, t.company.id, templateId);
    await page.read();
    await page.add([{ id: "here-each", library: "zz-each", once: true }], [...baseSectionIds(page.live.state), "here-each"]);
    expect(page.company.problems).toEqual([]);
    expect(liveSectionRows(page.live).map(({ id, number, on }) => [id, number, on])).toEqual([["open", null, true], ["here-each", "1.", true]]);
    expect(liveSectionRows(page.live)[1]!.about).toContain("for each director");
    await page.reload();
    const { result, documentId } = await page.generate();
    expect(result).toMatchObject({ status: "GENERATED" });
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect([count(content, "ZZ CONSENT TO ACT"), count(content, ", consent.")]).toEqual([1, 2]);
  });

  it("joins the two rows of an older template when a document uses it, and says the same", async () => {
    const templateId = (await createTemplate(t.ctx, {
      name: "ZZ UX TEST Older", category: "RESOLUTION", pageSize: "A4",
      contentJson: { type: "doc", content: [section("head", { title: "1. ZZ APPOINTMENT", numbered: true }, { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "ZZ APPOINTMENT" }] }), section("body", { title: "ZZ to be appointed", repeat: "directors" }, line("THAT {{director.name}} be appointed."))] },
    })).value.id;
    const page = makeSetupPage(t.ctx, t.company.id, templateId);
    await page.read();
    expect(liveSectionRows(page.live).map(({ id }) => id)).toEqual(["head"]);
    const { documentId } = await page.generate();
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect([count(content, "ZZ APPOINTMENT"), count(content, "be appointed.")]).toEqual([1, 2]);
  });

  // A document as a draft from before the two rows were one kept it: nothing says that one stands under the other.
  const older = (live: LiveDocument): LiveDocument => JSON.parse(JSON.stringify(live, (key, value) => (key === "partOf" ? undefined : value)));
  const write = (live: LiveDocument): LiveDocument => JSON.parse(JSON.stringify(live).replaceAll(" be appointed.", " be appointed. ZZ TYPED"));
  const said = async (documentId: string) => {
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    return ["ZZ APPOINTMENT", "be appointed.", "ZZ TYPED"].map((words) => count(content, words));
  };
  it.each([
    { name: "with words typed", change: write, rows: [["head", true]], says: [1, 2, 2] },
    { name: "with only the words off", change: (live: LiveDocument) => switchLiveSection(write(live), "body", false), rows: [["head", true], ["body", false]], says: [1, 0, 0] },
    { name: "with only the heading off", change: (live: LiveDocument) => switchLiveSection(write(live), "head", false), rows: [["head", false], ["body", true]], says: [0, 2, 2] },
    { name: "with the heading off and on, and the words off", change: (live: LiveDocument) => switchLiveSection(switchLiveSection(switchLiveSection(live, "head", false), "head", true), "body", false), rows: [["head", true], ["body", false]], says: [1, 0, 0] },
  ])("opens and prints an older draft as it was: $name", async ({ change, rows, says }) => {
    const content = [section("open", {}, line("ZZ opening")), section("head", { title: "ZZ APPOINTMENT", numbered: true }, { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "ZZ APPOINTMENT" }] }), section("body", { title: "ZZ to be appointed", repeat: "directors" }, line("THAT {{director.name}} be appointed."))];
    const templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Old draft", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content } })).value.id;
    const page = makeSetupPage(t.ctx, t.company.id, templateId);
    await page.read();
    page.edit(change(older(page.live)));
    await page.reload();
    expect(page.one.lost).toBe(false);
    const shown = () => liveSectionRows(page.live).map(({ id, on }) => [id, on]);
    expect(shown()).toEqual([["open", true], ...rows]);
    // Made, and made again: what the batch keeps says the same.
    expect(await said((await page.generate()).documentId)).toEqual(says);
    if (rows.length === 1) return;
    // The switch that was off goes on, and they are one row with every word.
    page.edit(switchLiveSection(page.live, rows.find(([, on]) => !on)![0] as string, true));
    await page.reload();
    expect(shown()).toEqual([["open", true], ["head", true]]);
    page.edit(switchLiveSection(page.live, "head", false));
    await page.reload();
    expect(shown()).toEqual([["open", true], ["head", false]]);
  });

  it("keeps the order of the people of an older draft whose two rows are switched apart, and when they become one", async () => {
    const content = [section("open", {}, line("ZZ opening")), section("head", { title: "ZZ APPOINTMENT", numbered: true }, { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "ZZ APPOINTMENT" }] }), section("body", { title: "ZZ to be appointed", repeat: "directors" }, line("THAT {{director.name}} be appointed."))];
    const templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Old order", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content } })).value.id;
    const page = makeSetupPage(t.ctx, t.company.id, templateId);
    await page.read();
    page.edit(switchLiveSection(older(page.live), "head", false));
    await page.reload();
    const LIST = "repeat.directors";
    const before = peopleOrder(page.live.state, LIST);
    page.edit(arrangePeople(page.live, LIST, before.toReversed()));
    await page.reload();
    expect(liveSectionRows(page.live).map(({ id, on }) => [id, on])).toEqual([["open", true], ["head", false], ["body", true]]);
    expect(peopleOrder(page.live.state, LIST)).toEqual(before.toReversed());
    const names = () => [...renderLiveHtml(page.live).matchAll(/THAT (ZZ [A-Za-z ]+?) be appointed/g)].map(([, name]) => name);
    const now = names();
    expect(now).toHaveLength(2);
    // One of them off, the heading on: one row again, and each at their place.
    page.edit(removePerson(page.live, LIST, page.live.state.people[LIST]![0]!.key));
    page.edit(switchLiveSection(page.live, "head", true));
    await page.reload();
    expect(liveSectionRows(page.live).map(({ id, on }) => [id, on])).toEqual([["open", true], ["head", true]]);
    expect(names()).toEqual(now.slice(1));
    expect(peopleOrder(page.live.state, LIST)).toEqual(before.toReversed());
  });

  it("keeps the words of a section of the library that an older draft added", async () => {
    const templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Old added", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [section("open", {}, line("ZZ opening"))] } })).value.id;
    const page = makeSetupPage(t.ctx, t.company.id, templateId);
    await page.read();
    await page.add([{ id: "here-each", library: "zz-each" }], ["open", "here-each"]);
    page.edit(JSON.parse(JSON.stringify(page.live).replaceAll(", consent.", ", consent. ZZ TYPED")));
    await page.reload();
    expect(page.one.lost).toBe(false);
    expect(baseSectionIds(page.live.state)).toEqual(["open", "here-each"]);
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: (await page.generate()).documentId } });
    expect([count(content, "ZZ CONSENT TO ACT"), count(content, "consent. ZZ TYPED")]).toEqual([2, 2]);
  });

  it("goes to the library as one section and comes back the same", async () => {
    const [head, part] = [section("h", { title: "ZZ Removal", numbered: true }, { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "ZZ REMOVAL" }] }), section("p", { repeat: "directors", partOf: "h" }, line("THAT {{director.name}} be removed."))];
    const { value } = await createTemplate(t.ctx, { name: "ZZ UX TEST Share", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [head, part] } });
    const shared = await saveSectionToLibrary(t.ctx, { templateId: value.id, section: head, part });
    expect(await db.templatePartial.findUniqueOrThrow({ where: { id: shared.id } })).toMatchObject({ header: "ZZ REMOVAL", category: "RESOLUTION", settings: { repeat: "directors" } });
    expect(shared.content).toEqual(head!.content);
    expect(JSON.stringify(shared.under)).toContain("{{> " + shared.name + "}}");
  });
});
