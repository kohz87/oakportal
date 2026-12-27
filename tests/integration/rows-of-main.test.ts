// @vitest-environment node
import "./load-test-env";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/ids/new-id";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { personCopyId } from "@/lib/live-doc/people/person-copy-id";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import { moveLiveSection } from "@/lib/live-doc/sections/move-live-section";
import { switchLiveSection } from "@/lib/live-doc/sections/switch-live-section";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { INITIAL_WIZARD_STATE, type WizardState } from "../../src/app/(staff)/documents/generate/_lib/wizard-types";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// What the code of main before the list of sections (45d23b1f) wrote, run by itself on the test database: a saved batch of two documents with words, switches and resolutions of its own, the two drafts made
// from it, one of them edited, and a batch that was started and not made. Made-up data, without the PDF files; each test gets it under ids of its own.
type Rows = { workspaceId: string; userId: string; companyId: string; made: string[]; open: { batchId: string; items: { itemId: string; documentId: string }[] }; rows: Record<string, Record<string, unknown>[]> };
const WRITTEN = readFileSync(fileURLToPath(new URL("../helpers/main-rows.json", import.meta.url)), "utf8");
const ORDER = ["companyOfficer", "templatePartial", "documentTemplate", "documentTemplateVersion", "generationWizardDraft", "documentGenerationBatch", "generatedDocument", "documentGenerationBatchItem", "generatedDocumentVersion"] as const;

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let main: Rows;
beforeEach(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("rows-of-main");
  await db.templatePartial.deleteMany({ where: { workspaceId: t.workspaceId } });
  const { workspaceId, userId, companyId } = JSON.parse(WRITTEN) as Rows;
  const ids = new Map([[workspaceId, t.workspaceId], [userId, t.userId], [companyId, t.company.id]]);
  let text = WRITTEN.replace(/\bc[a-z0-9]{24}(?:[a-z0-9]{3})?\b/g, (id) => ids.get(id) ?? ids.set(id, newId()).get(id)!);
  // A person's copy of a section has an id worked out from theirs.
  const copy = (officer: string) => personCopyId("each", "officer:" + officer);
  for (const { id } of (JSON.parse(WRITTEN) as Rows).rows.companyOfficer!) text = text.replaceAll(copy(id as string), copy(ids.get(id as string)!));
  main = JSON.parse(text) as Rows;
  const models = db as unknown as Record<string, { createMany(args: { data: unknown[] }): Promise<unknown> }>;
  for (const model of ORDER) await models[model]!.createMany({ data: main.rows[model]! });
});
afterEach(() => deleteTestWorkspace(db, t.workspaceId));

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const say = (live: LiveDocument, said: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node, at) => (at === 0 ? { ...node, content: [...node.content!, line(said)] } : node)) } });
const row = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
const words = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
// Opens a draft, switches one section on or off, moves one, writes in it, saves and finalises it.
async function changeAndFinalise(documentId: string): Promise<string> {
  const { live, revision } = await getEditableDocument(t.ctx, { documentId });
  const rows = liveSectionRows(live!);
  const typed = (id: string) => JSON.stringify(live!.doc.content!.find((node) => node.attrs!.id === id) ?? "").includes("ZZTYPED");
  const free = rows.find(({ id, always, name }) => !always && !typed(id) && name !== "ZZ two")!;
  const next = say(switchLiveSection(moveLiveSection(live!, free.id, rows.length - 1), free.id, !free.on), "ZZNEW words.");
  await saveLiveDocument(t.ctx, { documentId, revision, contentJson: next.doc, liveState: next.state });
  expect(renderLiveHtml((await getEditableDocument(t.ctx, { documentId })).live!)).toBe(renderLiveHtml(next));
  await finaliseGeneratedDocument(t.ctx, { documentId });
  const { status, content } = await row(documentId);
  expect(status).toBe("FINALIZED");
  expect(content).toContain("ZZNEW words.");
  return words(content);
}

describe("what main wrote before documents had one list of sections (integration)", () => {
  it("a saved batch opens with every word, switch and resolution it had, and is made and finalised", async () => {
    const { state, gone } = await getWizardDraft(t.ctx, main.rows.generationWizardDraft![0]!.id as string);
    expect(gone).toEqual([]);
    const said = ["ZZTYPED opening.", "ZZTYPED of Tan.", "ZZTYPED resolution."];
    const all: string[] = [];
    for (const templateId of state.templateIds) {
      const only = <T,>(map: Record<string, Record<string, T>>) => Object.fromEntries(Object.entries(map).map(([company, list]) => [company, Object.fromEntries(Object.entries(list).filter(([id]) => id === templateId))]));
      const { batch, companies } = state.sectionTicks;
      const page = makeSetupPage(t.ctx, t.company.id, templateId, { ...INITIAL_WIZARD_STATE, ...(state as WizardState), step: 3, templateIds: [templateId], own: only(state.own), wording: only(state.wording as WizardState["wording"]), sectionTicks: { batch: Object.fromEntries(Object.entries(batch).filter(([id]) => id === templateId)), companies: only(companies) } });
      await page.read();
      expect([page.one.lost, page.company.problems]).toEqual([false, []]);
      const { result, documentId } = await page.generate();
      expect(result).toMatchObject({ status: "GENERATED" });
      // The same page as main made from it.
      const old = main.rows.generatedDocument!.find((one) => one.templateId === templateId && one.id !== main.made[0] && main.made.includes(one.id as string));
      if (old) expect(words((await row(documentId)).content)).toBe(words(old.content as string));
      all.push(await changeAndFinalise(documentId));
    }
    for (const one of said) expect(all.join(" ")).toContain(one);
    expect(all.join(" ")).toMatch(/RESOLVED two\./);
  }, 60_000);

  it("a draft that was made, also one that was edited, opens as it was stored and is changed and finalised", async () => {
    for (const documentId of main.made) {
      const stored = await row(documentId);
      const { live, repaired } = await getEditableDocument(t.ctx, { documentId });
      expect(repaired).toBe(false);
      expect(live!.doc).toEqual(stored.contentJson);
      const text = await changeAndFinalise(documentId);
      expect(text).toContain("ZZTYPED");
      if (stored.content.includes("ZZSAVED")) expect(text).toContain("ZZSAVED later.");
    }
  }, 60_000);

  it("a batch that was started and not made is made, changed and finalised", async () => {
    for (const { itemId, documentId } of main.open.items) {
      expect(await generateBatchItem(t.ctx, { batchId: main.open.batchId, itemId })).toMatchObject({ status: "GENERATED" });
      await changeAndFinalise(documentId);
    }
  }, 60_000);
});
