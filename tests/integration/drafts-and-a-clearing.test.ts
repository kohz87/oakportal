// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { listGenerationWork } from "@/server/generation/list-generation-work";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startPageBatch } from "@/server/generation/start-page-batch";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import { undoBinGroup } from "@/server/templates/clear/undo-bin-group";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { planClearing } from "./helpers/plan-clearing";

vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async () => ({ bytes: Buffer.from("%PDF-1.4 ZZ UX TEST"), anchors: [] }) }));

let t: Awaited<ReturnType<typeof makeClearFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeClearFixture("drafts-clearing");
}, 60_000);
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.ws.id);
});
const stateOf = (...templateIds: string[]) => ({ step: 3, steps: 3, templateIds, companyIds: [t.companies[0]!.id], category: "All", query: "", masterValues: {}, sendKey: "zz-clearing-key" });
const stored = (id: string) => db.generationWizardDraft.findUnique({ where: { id } });
const clear = async () => clearTemplates(t.owner, { go: await planClearing(t.owner, { templateIds: [t.byName.id] }), word: "REMOVE" });
const input = (...templateIds: string[]) => ({ templateIds, companyIds: [t.companies[0]!.id], masterValues: {}, fillDefaults: true });

describe("a draft and a clearing of templates (integration)", () => {
  it("resumes from the list without the template that is gone, stays when its documents are refused, and Undo gives it back whole", async () => {
    const saved = await saveWizardDraft(t.owner, { state: stateOf(t.plain.id, t.byName.id) });
    const before = await stored(saved.id);
    const moved = await clear();
    expect((await listGenerationWork(t.owner, { status: "all", q: "", page: 1, limit: 20 } as never)).rows.some((row) => JSON.stringify(row).includes(saved.id))).toBe(true);
    const opened = await getWizardDraft(t.owner, saved.id);
    expect(opened).toMatchObject({ savedAt: saved.updatedAt.toISOString(), gone: [{ id: t.plain.id, why: "bin" }] });
    // A page that was open when the templates went: its documents are refused by name, and the draft stays at the version the page has.
    await expect(startPageBatch(t.owner, input(t.plain.id, t.byName.id), "zz-clearing-first", { id: saved.id, seenAt: opened.savedAt })).rejects.toThrow("ZZ UX TEST Plain letter is in the recycle bin.");
    expect(await stored(saved.id)).toEqual(before);
    expect(await db.documentGenerationBatch.count({ where: { workspaceId: t.ws.id } })).toBe(0);

    await undoBinGroup(t.owner, { groupId: moved.groupId });
    expect(await stored(saved.id)).toEqual(before);
    expect((await getWizardDraft(t.owner, saved.id)).gone).toEqual([]);
    // Bound to its version still: it is made once, with both.
    const { batchId, items } = await startPageBatch(t.owner, input(t.plain.id, t.byName.id), "zz-clearing-first", { id: saved.id, seenAt: opened.savedAt });
    expect(items).toHaveLength(2);
    expect(await stored(saved.id)).toBeNull();

    // Started before a clearing, it finishes after one; its draft opens, is saved and finalised once the template is gone for good.
    await clear();
    const mine = items.find((item) => item.templateId === t.plain.id) ?? items[0]!;
    expect(await generateBatchItem(t.owner, { batchId, itemId: mine.itemId })).toMatchObject({ status: "GENERATED" });
    for (const item of items) if (item !== mine) await generateBatchItem(t.owner, { batchId, itemId: item.itemId });
    await purgeDeletedBefore(t.owner, new Date(Date.now() + 1000));
    const doc = await getEditableDocument(t.owner, { documentId: mine.documentId });
    expect([doc.repaired, doc.stops]).toEqual([false, []]);
    expect(JSON.stringify(doc.live)).toContain("ZZ inner words");
    await saveLiveDocument(t.owner, { documentId: doc.id, revision: doc.revision, contentJson: doc.live!.doc, liveState: doc.live!.state });
    await finaliseGeneratedDocument(t.owner, { documentId: doc.id });
  }, 120_000);
});
