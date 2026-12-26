// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { chosenSections } from "@/lib/live-doc/chosen-sections";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { isItemSection } from "@/lib/templates/resolutions/is-item-section";
import type { ResolutionItem, ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { listNeededKeys } from "@/server/generation/list-needed-keys";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { restoreTemplateVersion } from "@/server/templates/versions/restore-template-version";
import { listClauseChoices } from "@/server/templates/list-clause-choices";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";
import { saveTemplateResolutions } from "@/server/templates/save-template-resolutions";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { generateDocumentTool } from "@/server/mcp/tools/generate-document";
import { toAgentTemplate } from "@/server/mcp/output/to-agent-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

const printed = vi.hoisted(() => ({ html: "" }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async ({ html }: { html: string }) => ((printed.html = html), new TextEncoder().encode("%PDF-1.4 ZZ UX TEST")) }));

const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
async function setup(label: string) {
  const t = await makeResolutionFixture(label);
  workspaces.push(t.workspaceId);
  const base = { templateIds: [t.template.id], masterValues: { "resolution.date": "2026-12-25" } };
  const own = (list: ResolutionList) => ({ own: { [t.company.id]: { [t.template.id]: { resolutions: list } } } });
  const open = (more: object = {}) => openSetupDocuments(t.ctx, { ...base, companyId: t.company.id, open: base.templateIds, ...more });
  const make = async (more: object, shown?: LiveDocument) => {
    const { batchId, items } = await startGenerationBatch(t.ctx, { ...base, companyIds: [t.company.id], fillDefaults: true, ...more });
    const result = await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId, ...(shown ? { shown: JSON.stringify(shown) } : {}) });
    return { result, stored: await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } }) };
  };
  return { ...t, own, open, make };
}
const text = (html: string) => html.replace(/^[\s\S]*<body[^>]*>/, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const page = (live: LiveDocument) => text(renderLiveHtml(live));
const custom = (id: string, heading: string, body: string): ResolutionItem => ({ id, kind: "CUSTOM", heading, body });

describe("the resolutions of a document before it is made (integration)", () => {
  it("are the template's own with their wording, numbers and questions, and the draft prints what was shown", async () => {
    const t = await setup("res-preset");
    const blank = (await t.open()).documents[0]!;
    // A question the clause shares with the template is asked once, and answered in both places.
    expect(blank.live.state.fieldOrder.filter((key) => !key.startsWith("company."))).toEqual(["custom.bankName", "resolution.date", "custom.newOffice"]);
    expect(blank.resolutions).toMatchObject({ subject: "ZZ Subject of the day", takesSubject: true, problems: {} });
    const more = { masterValues: { "resolution.date": "2026-12-25", "custom.bankName": "ZZ Bank", "custom.newOffice": "1 ZZ Road" } };
    const { documents, problems } = await t.open(more);
    expect(problems).toEqual([]);
    const shown = page(documents[0]!.live);
    expect(shown).toBe("Resolutions of Kopi Lane Holdings Pte. Ltd. ZZ Subject of the day 1. OPENING OF BANK ACCOUNT RESOLVED that an account be opened with ZZ Bank on 25 Dec 2026. 2. CHANGE OF OFFICE RESOLVED that the office move to 1 ZZ Road. Dated 25 Dec 2026");
    const { result, stored } = await t.make(more, documents[0]!.live);
    expect(result.status).toBe("GENERATED");
    expect(text(stored.content)).toBe(shown);
  });

  it("can be put in another order, switched off, added twice from one clause and written by hand, for this document", async () => {
    const t = await setup("res-own");
    const [bank, office] = t.preset.sections as [ResolutionItem, ResolutionItem];
    const again: ResolutionItem = { id: "three", kind: "PARTIAL", heading: "SECOND ACCOUNT", partialId: t.bank.id, copy: 2 };
    const list = { subject: "", items: [{ ...office, on: false as const }, again, custom("four", "THANKS", "RESOLVED to thank {{custom.chair}}."), bank] };
    const first = (await t.open(t.own(list))).documents[0]!.live.state.fieldOrder;
    const second = first.find((key) => key.startsWith("custom.r2_"))!;
    const more = { ...t.own(list), masterValues: { "resolution.date": "2026-12-25", "custom.bankName": "ZZ One", [second]: "ZZ Two", "custom.chair": "ZZ Chair" } };
    const live = (await t.open(more)).documents[0]!.live;
    // Both clauses ask the bank, each its own; the date is the document's. A field in somebody's own wording is one of its questions.
    expect(page(live)).toMatch(/^Resolutions of Kopi Lane Holdings Pte\. Ltd\. 1\. SECOND ACCOUNT RESOLVED that an account be opened with ZZ Two on 25 Dec 2026\. 2\. THANKS RESOLVED to thank ZZ Chair\. 3\. OPENING OF BANK ACCOUNT RESOLVED that an account be opened with ZZ One on 25 Dec 2026\. Dated 25 Dec 2026$/);
    const { stored } = await t.make(more, live);
    expect(text(stored.content)).toBe(page(live));
    expect(stored.content).not.toContain("RESOLVED that the office");
  });

  it("whose clause is deleted or missing are told, and never print empty", async () => {
    const t = await setup("res-gone");
    await db.templatePartial.update({ where: { id: t.office.id }, data: { deletedAt: new Date() } });
    const { documents, problems } = await t.open();
    expect(documents[0]!.resolutions!.problems).toEqual({ two: "Its section “ZZ zz-office” is in the recycle bin. Restore it there, or take this resolution out." });
    expect(problems.map((one) => one.message)).toEqual(["Resolution “CHANGE OF OFFICE” in ZZ UX TEST Resolutions cannot be printed. Its section “ZZ zz-office” is in the recycle bin. Restore it there, or take this resolution out."]);
    await expect(t.make({})).rejects.toThrow("cannot be printed");
    // Switched off or taken out, it stands in nobody's way.
    const items = t.preset.sections.map((item) => (item.id === "two" ? { ...item, on: false as const } : item));
    expect((await t.make({ ...t.own({ subject: "", items }) })).result.status).toBe("GENERATED");
    const missing = await t.open(t.own({ subject: "", items: [{ id: "x", kind: "PARTIAL", heading: "ZZ X", partialId: "no-such-clause" }] }));
    expect(missing.documents[0]!.resolutions!.problems).toEqual({ x: "Its standard clause is not in this workspace." });
  });

  it("whose clause has only text from before the editor say so, and not that it has none", async () => {
    const t = await setup("res-older-text");
    await db.templatePartial.update({ where: { id: t.office.id }, data: { contentJson: Prisma.DbNull, content: "<p>RESOLVED that the office move.</p>" } });
    const { documents } = await t.open();
    expect(documents[0]!.resolutions!.problems.two).toBe("Its standard clause “ZZ zz-office” holds only older text, which cannot be used here. Open it in Setup › Templates › Sections and publish it.");
    await db.templatePartial.update({ where: { id: t.office.id }, data: { content: "<p> </p>" } });
    expect((await t.open()).documents[0]!.resolutions!.problems.two).toBe("Its standard clause “ZZ zz-office” has no text yet.");
  });

  it("have an optional part of a clause switched by a tick of its own, which means nothing once the resolution is gone", async () => {
    const t = await setup("res-optional");
    const line = (words: string) => ({ type: "paragraph", content: [{ type: "text", text: words }] });
    await db.templatePartial.update({ where: { id: t.office.id }, data: { contentJson: { type: "doc", content: [line("RESOLVED to move."), { type: "oakSection", attrs: newSectionAttrs("extra", "ZZ Extra", "off"), content: [line("ZZ and to tell everybody.")] }] } } });
    const [extra] = chosenSections((await t.open()).documents[0]!.live).filter(({ attrs }) => attrs.title === "ZZ Extra");
    expect(isItemSection(extra!.attrs, ["one", "two"])).toBe(false);
    const ticks = (id: string) => ({ sections: { batch: {}, companies: { [t.company.id]: { [t.template.id]: { [id]: true } } } } });
    expect(page((await t.open()).documents[0]!.live)).not.toContain("tell everybody");
    const { documents } = await t.open(ticks(extra!.attrs.id));
    expect(page(documents[0]!.live)).toContain("RESOLVED to move. ZZ and to tell everybody.");
    expect(text((await t.make(ticks(extra!.attrs.id), documents[0]!.live)).stored.content)).toContain("ZZ and to tell everybody.");
    expect(page((await t.open({ ...ticks(extra!.attrs.id), ...t.own({ subject: "", items: [t.preset.sections[0]!] }) })).documents[0]!.live)).not.toContain("tell everybody");
    await expect(t.open(ticks("no-such-section"))).rejects.toThrow("not in its template any more");
  });

  it("that were all taken out do not come back from older typed text", async () => {
    const t = await setup("res-emptied");
    const masterValues = { "resolution.date": "2026-12-25", "resolution.items": "## OLDER\nRESOLVED before." };
    const { documents } = await t.open({ masterValues, ...t.own({ subject: "", items: [] }) });
    expect(documents[0]!.resolutions!.items).toEqual([]);
    expect(page(documents[0]!.live)).not.toContain("OLDER");
    const { stored } = await t.make({ masterValues, ...t.own({ subject: "", items: [] }) });
    expect(stored.content).not.toContain("RESOLVED before");
  });

  it("typed as text in an older draft or by an automation become items of their own", async () => {
    const t = await setup("res-text");
    const { documents } = await t.open({ masterValues: { "resolution.date": "2026-12-25", "resolution.items": "ZZ Older subject\n## FIRST\nRESOLVED one.\n## SECOND\nRESOLVED two." } });
    expect(page(documents[0]!.live)).toBe("Resolutions of Kopi Lane Holdings Pte. Ltd. ZZ Older subject 1. FIRST RESOLVED one. 2. SECOND RESOLVED two. Dated 25 Dec 2026");
    expect(documents[0]!.resolutions!.items.map(({ kind, heading }) => [kind, heading])).toEqual([["CUSTOM", "FIRST"], ["CUSTOM", "SECOND"]]);
    expect(documents[0]!.asks).toEqual([]);
  });

  it("typed as text, in a draft where the place for them or their subject was switched off, stay off until somebody switches one on", async () => {
    const t = await setup("res-text-off");
    const slot = JSON.parse(JSON.stringify(t.template.contentJson).replace(/("id":"slot"[^}]*"use":)"required"/, '$1"on"')) as Prisma.InputJsonObject;
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: slot } });
    const more = { masterValues: { "resolution.date": "2026-12-25", "resolution.items": "ZZ Older subject\n## FIRST\nRESOLVED one.\n## SECOND\nRESOLVED two." } };
    const ticks = { slot: false, subject: false };
    for (const sections of [{ batch: { [t.template.id]: ticks }, companies: {} }, { batch: {}, companies: { [t.company.id]: { [t.template.id]: ticks } } }]) {
      const { documents } = await t.open({ ...more, sections });
      expect(page(documents[0]!.live)).toBe("Resolutions of Kopi Lane Holdings Pte. Ltd. Dated 25 Dec 2026");
      const { items } = documents[0]!.resolutions!;
      expect(items.map(({ heading, on }) => [heading, on])).toEqual([["FIRST", false], ["SECOND", false]]);
      expect(text((await t.make({ ...more, sections }, documents[0]!.live)).stored.content)).not.toContain("RESOLVED");
      const { on: _off, ...first } = items[0]!;
      void _off;
      expect(page((await t.open({ ...more, sections, ...t.own({ subject: "", items: [first as ResolutionItem, items[1]!] }) })).documents[0]!.live)).toContain("1. FIRST RESOLVED one. Dated");
    }
  });

  it("typed as text without a heading line are one resolution without a heading, and never the template's own", async () => {
    const t = await setup("res-plain-text");
    const more = { masterValues: { "resolution.date": "2026-12-25", "resolution.items": "RESOLVED to {{thank}} everybody.\n\nAnd more." } };
    const { documents, problems } = await t.open(more);
    expect(problems).toEqual([]);
    expect(documents[0]!.resolutions!.items.map(({ kind, heading }) => [kind, heading])).toEqual([["CUSTOM", ""]]);
    const { stored } = await t.make(more, documents[0]!.live);
    expect(text(stored.content).replaceAll("\u2060", "")).toMatch(/^Resolutions of Kopi Lane Holdings Pte\. Ltd\. 1\. RESOLVED to \{\{thank\}\} everybody\. And more\. Dated 25 Dec 2026$/);
  });

  it("are typed by an agent in place of the template's own, whose questions it is not asked then", async () => {
    const t = await setup("res-agent-text");
    const agent = { ...t.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "ZZ UX TEST helper" };
    const keys = (await listNeededKeys(t.ctx, [t.template.id])).get(t.template.id)!;
    expect(toAgentTemplate(t.template, keys).fields).toContainEqual({ key: "resolution.items", personOnly: false, optional: true });
    await db.mcpToolSetting.create({ data: { workspaceId: t.workspaceId, toolName: "generate_document", enabled: true } });
    const ask = (answers: Record<string, string>) => runMcpTool({ ctx: agent, tool: generateDocumentTool, args: { templateId: t.template.id, companyId: t.company.id, answers: { "resolution.date": "2026-12-25", ...answers } }, scopes: ["generate_document"], tokenId: "zz-token-res" });
    expect((await ask({ "resolution.items": "## THANKS\nRESOLVED to thank everybody." })).isError).toBeFalsy();
    expect(text((await db.generatedDocument.findFirstOrThrow({ where: { workspaceId: t.workspaceId } })).content)).toBe("Resolutions of Kopi Lane Holdings Pte. Ltd. 1. THANKS RESOLVED to thank everybody. Dated 25 Dec 2026");
    // With its own text the questions of the clauses mean nothing.
    expect(JSON.stringify(await ask({ "resolution.items": "## THANKS\nRESOLVED.", "custom.bankName": "ZZ Bank" }))).toContain("has no field custom.bankName");
  });

  it("are asked of an agent by their questions", async () => {
    const t = await setup("res-agent");
    expect((await listNeededKeys(t.ctx, [t.template.id])).get(t.template.id)!.keys.sort()).toEqual(["custom.bankName", "custom.newOffice", "resolution.date"]);
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { resolutionPreset: { subject: "", sections: [] } } });
    expect((await listNeededKeys(t.ctx, [t.template.id])).get(t.template.id)!.keys).toContain("resolution.items");
  });
});

describe("the resolutions a template starts with (integration)", () => {
  it("are in its preview as in a new document, and one that cannot be printed says so there", async () => {
    const t = await setup("res-preview");
    const preview = async (ticks = {}) => {
      printed.html = "";
      await renderTemplatePdf(t.ctx, t.template.id, ticks);
      return text(printed.html);
    };
    // Each question stands there by its name until a document answers it.
    const names = (words: string) => words.replace(/1\. OPENING.*?RESOLVED that an account be opened with .*? on .*?\./, "1. OPENING").replace(/RESOLVED that the office move to .*?\./, "OFFICE");
    expect(names(await preview())).toMatch(/^Resolutions of .* ZZ Subject of the day 1\. OPENING 2\. CHANGE OF OFFICE OFFICE Dated /);
    expect(await preview({ slot: false, subject: false })).not.toMatch(/RESOLVED|Subject of the day/);
    await db.templatePartial.update({ where: { id: t.office.id }, data: { deletedAt: new Date() } });
    expect(await preview()).toContain("This resolution cannot be printed. Its section “ZZ zz-office” is in the recycle bin. Restore it there, or take this resolution out.");
  });

  it("are saved as its next version, opened in new documents, and come back with an earlier version", async () => {
    const t = await setup("res-template");
    const { version } = await saveTemplateResolutions(t.ctx, { templateId: t.template.id, seenVersion: t.template.version, list: { subject: "", items: [custom("a", "ZZ OWN", "RESOLVED so."), t.preset.sections[0]!] } });
    expect(version).toBe(t.template.version + 1);
    expect((await t.open()).documents[0]!.resolutions!.items.map((item) => item.heading)).toEqual(["ZZ OWN", "OPENING OF BANK ACCOUNT"]);
    expect(await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId: t.template.id, version } })).toMatchObject({ reason: "resolutions" });
    expect(await db.auditLog.count({ where: { workspaceId: t.workspaceId, action: "TEMPLATE_RESOLUTIONS_UPDATED" } })).toBe(1);
    // Somebody else's page is out of date now.
    await expect(saveTemplateResolutions(t.ctx, { templateId: t.template.id, seenVersion: t.template.version, list: { subject: "", items: [] } })).rejects.toThrow();
    const emptied = await saveTemplateResolutions(t.ctx, { templateId: t.template.id, seenVersion: version, list: { subject: "", items: [] } });
    expect((await t.open()).documents[0]!.resolutions!.items).toEqual([]);
    await restoreTemplateVersion(t.ctx, { templateId: t.template.id, version, seenVersion: emptied.version });
    expect((await t.open()).documents[0]!.resolutions!.items.map((item) => item.heading)).toEqual(["ZZ OWN", "OPENING OF BANK ACCOUNT"]);
  });

  it("take only standard clauses of the workspace, from a person who may change templates", async () => {
    const [t, other] = [await setup("res-mine"), await setup("res-other")];
    const save = (item: ResolutionItem, ctx = t.ctx) => saveTemplateResolutions(ctx, { templateId: t.template.id, seenVersion: t.template.version, list: { subject: "", items: [item] } });
    await expect(save({ id: "a", kind: "PARTIAL", heading: "ZZ A", partialId: other.bank.id })).rejects.toThrow("not there any more");
    await expect(save(custom("a", "ZZ A", " "))).rejects.toThrow("Write the wording");
    await expect(save(custom("a", "ZZ A", "Text"), { ...t.ctx, actor: "agent" })).rejects.toThrow();
    await db.templatePartial.create({ data: { workspaceId: t.workspaceId, name: "a-letter", content: "", placeholders: [], category: "OTHER", createdById: t.userId } });
    expect((await listClauseChoices(t.ctx)).map(({ name, heading, forResolutions }) => [name, heading, forResolutions])).toEqual([["ZZ zz-bank", "OPENING OF BANK ACCOUNT", true], ["ZZ zz-office", "CHANGE OF OFFICE", true], ["a-letter", "a-letter", false]]);
  });
});
