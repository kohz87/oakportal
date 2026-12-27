// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { WIZARD_DRAFT_LIST_LIMIT } from "@/server/generation/drafts/wizard-draft-limit";
import { createTemplate } from "@/server/templates/create-template";
import { loadDraftStates } from "@/app/(staff)/documents/generated/_data/load-draft-states";
import { loadDraftDocuments } from "@/server/generation/drafts/load-draft-documents";
import { findMadeFromDraft } from "@/server/generation/drafts/find-made-from-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { listGenerationWork } from "@/server/generation/list-generation-work";
import { startPageBatch } from "@/server/generation/start-page-batch";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { loadDraftWorkflow } from "@/server/generation/workflow/load-draft-workflow";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeGenerateFixture } from "./helpers/make-generate-fixture";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const ALL = { status: "all" as const, q: "", page: 1, limit: 50 };

async function setup(label: string) {
  const t = await makeGenerateFixture(label);
  workspaces.push(t.ws.id);
  const role = await makeRole(t.ws.id, [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["companies", "READ"], ["templates", "READ"], ["contacts", "READ"], ["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"], ["vault", "READ"], ["vault", "CREATE"]]);
  const user = await makeUser({ name: "ZZ UX TEST Colleague" });
  await makeMembership(user.id, t.ws.id, role.id);
  const draft = (step: number, templates: { id: string }[], companies: { id: string }[]) => saveWizardDraft(t.full, { state: { step, steps: 3, templateIds: templates.map(({ id }) => id), companyIds: companies.map(({ id }) => id), category: "All", query: "", masterValues: {} } });
  const make = async (companies: { id: string }[]) => {
    const { batchId, items } = await startGenerationBatch(t.full, { templateIds: [t.resolution.id, t.consent.id], companyIds: companies.map(({ id }) => id), masterValues: {}, fillDefaults: true });
    for (const { itemId } of items) await generateBatchItem(t.full, { batchId, itemId });
    return { batchId, ids: items.map(({ documentId }) => documentId) };
  };
  return { ...t, colleague: personCtx(user.id, t.ws.id, role.id), draft, make };
}

describe("the list of documents (integration)", () => {
  it("says that older drafts are left out only when somebody has more than it holds, and only where drafts are listed", async () => {
    const t = await setup("gen-list-limit");
    const saved = await t.draft(1, [t.letter], []);
    const { state, title, userId, workspaceId } = await db.generationWizardDraft.findUniqueOrThrow({ where: { id: saved.id } });
    const add = (count: number, by = userId) => db.generationWizardDraft.createMany({ data: Array.from({ length: count }, () => ({ workspaceId, userId: by, title, state: state as object })) });
    await add(WIZARD_DRAFT_LIST_LIMIT - 1);
    await add(1, t.colleague.userId!);
    const older = async (more: object = {}) => (await listGenerationWork(t.full, { ...ALL, ...more })).hasOlderDrafts;
    expect(await older()).toBe(false);
    await add(1);
    expect([await older(), await older({ status: "DRAFT" }), await older({ q: "zz" })]).toEqual([true, true, true]);
    expect([await older({ status: "FINALIZED" }), await older({ batchId: "zz" })]).toEqual([false, false]);
    expect((await listGenerationWork(t.full, ALL)).total).toBe(WIZARD_DRAFT_LIST_LIMIT);
  });

  it("has a person's unfinished generations among the made documents, by when they were last changed, with the step each was left at", async () => {
    const t = await setup("gen-list");
    const [kopi, kite] = [t.companies[0]!, t.companies[1]!];
    const first = await t.draft(1, [t.letter], []);
    const { ids, batchId } = await t.make([kopi]);
    const last = await t.draft(3, [t.resolution, t.consent], [kopi, kite]);
    const { rows, total, counts } = await listGenerationWork(t.full, ALL);
    expect(rows.map(({ id }) => id)).toEqual([last.id, ...rows.slice(1, 3).map(({ id }) => id), first.id]);
    expect(rows.slice(1, 3).map(({ id }) => id).sort()).toEqual([...ids].sort());
    expect(rows[0]).toMatchObject({ status: "DRAFT", step: 3, companyName: "2 companies", templateName: "2 templates" });
    expect(rows[3]).toMatchObject({ status: "DRAFT", step: 1, companyName: "", templateName: t.letter.name });
    expect(rows[1]!.step).toBeUndefined();
    expect([total, counts]).toEqual([4, { all: 4, DRAFT: 4, FINALIZED: 0, ARCHIVED: 0 }]);
    const ask = async (more: object, ctx = t.full) => (await listGenerationWork(ctx, { ...ALL, ...more })).rows.map(({ id }) => id);
    // The company somebody works on, the words they look for and the status apply to both.
    expect(await ask({ companyId: kite.id })).toEqual([last.id]);
    expect(await ask({ q: "cover letter" })).toEqual([first.id]);
    expect(await ask({ q: "harbour" })).toEqual([last.id]);
    expect(await ask({ status: "FINALIZED" })).toEqual([]);
    expect(await ask({ status: "DRAFT" })).toHaveLength(4);
    expect((await ask({ batchId })).sort()).toEqual([...ids].sort());
    // Nobody else's.
    expect((await ask({}, t.colleague)).sort()).toEqual([...ids].sort());
  }, 60_000);

  // GH12: the row of a batch opens to its companies and its documents.
  it("opens an unfinished batch to every document it will make, for its own person alone", async () => {
    const t = await setup("gen-open");
    const [kopi, kite] = [t.companies[0]!, t.companies[1]!];
    const saved = await t.draft(3, [t.resolution, t.consent], [kopi, kite]);
    expect((await listGenerationWork(t.full, ALL)).rows[0]).toMatchObject({ id: saved.id, documentCount: 4 });
    const opened = await loadDraftDocuments(t.full, saved.id);
    expect(opened).toMatchObject({ total: 4, more: 0 });
    expect(opened.companies.map(({ name, documents }) => [name, documents.map((one) => one.name)])).toEqual([kopi, kite].map(({ name }) => [name, [t.resolution.name, t.consent.name]]));
    await expect(loadDraftDocuments(t.colleague, saved.id)).rejects.toThrow("not there any more");
    const early = await t.draft(1, [t.letter, t.consent], []);
    expect(await loadDraftDocuments(t.full, early.id)).toMatchObject({ total: 2, companies: [{ name: null }] });
  }, 60_000);

  // Regression (GI, E): a letter the records fill said "No answers yet" here and "Complete" in step 3.
  it("says of every document of an unfinished batch what step 3 says", async () => {
    const t = await setup("gen-open-states");
    const [kopi, kite] = [t.companies[0]!, t.companies[1]!];
    const content = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "{{company.name}} (UEN {{company.uen}})" }] }] };
    const { value: filled } = await createTemplate(t.maker, { name: "ZZ UX TEST From the record", category: "LETTER", pageSize: "A4", contentJson: content });
    const saved = await t.draft(3, [filled, t.letter], [kopi, kite]);
    const words = async (ctx = t.full) => Object.fromEntries(Object.entries(await loadDraftStates(ctx, saved.id, [kopi.id, kite.id])).map(([id, all]) => [id, [filled.id, t.letter.id].map((one) => all[one]?.word)]));
    expect(await words()).toEqual({ [kopi.id]: ["Not opened yet", "2 to fill in"], [kite.id]: ["Not opened yet", "2 to fill in"] });
    // Somebody looked at one, answered one question of the other, and typed a secret.
    const row = await db.generationWizardDraft.findUniqueOrThrow({ where: { id: saved.id } });
    const own = { [kopi.id]: { [t.letter.id]: { masterValues: { "return.date": "2026-12-31" } } } };
    await db.generationWizardDraft.update({ where: { id: saved.id }, data: { state: { ...(row.state as object), own, seen: { [kopi.id]: { [filled.id]: "zz" } } } } });
    expect(await words()).toEqual({ [kopi.id]: ["Complete", "1 to fill in"], [kite.id]: ["Not opened yet", "2 to fill in"] });
    expect(Object.keys(await loadDraftStates(t.full, saved.id, [kite.id]))).toEqual([kite.id]);
    await expect(words(t.colleague)).rejects.toThrow("Draft not found");
  }, 60_000);

  it("loses none and repeats none over its pages, in every order", async () => {
    const t = await setup("gen-pages");
    await t.make([t.companies[0]!]);
    for (const step of [1, 2, 3]) await t.draft(step, [t.letter], [t.companies[1]!]);
    for (const sort of [undefined, ...(["title", "companyName", "status", "updatedAt", "createdByName", "templateName", "signedAt"] as const).flatMap((key) => (["asc", "desc"] as const).map((dir) => ({ key, dir })))]) {
      const whole = (await listGenerationWork(t.full, { ...ALL, sort })).rows.map(({ id }) => id);
      const pages = [];
      for (const page of [1, 2, 3]) pages.push(...(await listGenerationWork(t.full, { ...ALL, sort, page, limit: 2 })).rows.map(({ id }) => id));
      expect([sort, pages]).toEqual([sort, whole]);
      expect(new Set(pages).size).toBe(5);
    }
    expect((await listGenerationWork(t.full, { ...ALL, page: 99, limit: 2 })).page).toBe(3);
  }, 60_000);
});

describe("a made draft in the workflow (integration)", () => {
  it("comes with those made with it, and goes to e-signing with them only for whoever made them and while none is missing", async () => {
    const t = await setup("gen-flow");
    const { ids, batchId } = await t.make(t.companies);
    const flow = await loadDraftWorkflow(t.full, ids[0]!);
    expect(flow.documents.map(({ id }) => id)).toEqual(ids);
    expect(flow.documents.map(({ companyId }) => companyId)).toEqual(expect.arrayContaining(t.companies.map(({ id }) => id)));
    expect(flow.documents[0]!.toDo).toBeGreaterThan(0);
    expect(flow.batchId).toBe(batchId);
    expect((await loadDraftWorkflow(t.colleague, ids[0]!)).batchId).toBeNull();
    // One taken away: the others are still there, and are sent one by one.
    const mate = flow.documents.find((one) => one.id !== ids[0] && one.companyId === flow.documents[0]!.companyId)!;
    await db.generatedDocument.update({ where: { id: mate.id }, data: { deletedAt: new Date() } });
    const left = await loadDraftWorkflow(t.full, ids[0]!);
    expect(left.documents).toHaveLength(ids.length - 1);
    expect(left.batchId).toBeNull();
  }, 60_000);

  it("shows a finalised one as such beside it, and an older draft without a generation alone", async () => {
    const t = await setup("gen-alone");
    const { ids } = await t.make([t.companies[0]!]);
    await db.generatedDocument.update({ where: { id: ids[1]! }, data: { status: "FINALIZED" } });
    expect((await loadDraftWorkflow(t.full, ids[0]!)).documents.map(({ status }) => status)).toEqual(["DRAFT", "FINALIZED"]);
    await db.documentGenerationBatchItem.deleteMany({ where: { generatedDocumentId: ids[0]! } });
    expect(await loadDraftWorkflow(t.full, ids[0]!)).toMatchObject({ documents: [{ id: ids[0] }], batchId: null });
  }, 60_000);

  it("is found by the address of the draft it was made from", async () => {
    const t = await setup("gen-from");
    expect(await findMadeFromDraft(t.full, "zz-no-draft")).toBeNull();
    const input = { templateIds: [t.consent.id], companyIds: [t.companies[0]!.id], masterValues: {}, fillDefaults: true };
    const { items } = await startPageBatch(t.colleague, input, "draft-zz-was-here");
    expect(await findMadeFromDraft(t.colleague, "zz-was-here")).toBe(items[0]!.documentId);
    expect(await findMadeFromDraft(t.full, "zz-was-here")).toBeNull();
  }, 60_000);

  // Regressions: a window that was behind took away the newer draft with its start, and two windows made the documents twice.
  it("starts once from a draft, and only from the version the page has", async () => {
    const t = await setup("gen-claim");
    const input = { templateIds: [t.consent.id], companyIds: [t.companies[0]!.id], masterValues: {}, fillDefaults: true };
    const state = { step: 3, templateIds: input.templateIds, companyIds: input.companyIds, category: "All", query: "", masterValues: {} };
    const made = () => db.generatedDocument.count({ where: { workspaceId: t.ws.id } });
    const saved = await saveWizardDraft(t.colleague, { state });
    const old = { id: saved.id, seenAt: saved.updatedAt.toISOString() };
    await new Promise((done) => setTimeout(done, 5));
    const newer = await saveWizardDraft(t.colleague, { ...old, state: { ...state, masterValues: { note: "ZZ newer" } } });
    await expect(startPageBatch(t.colleague, input, "zz-window-two", old)).rejects.toMatchObject({ kind: "changed" });
    expect([await made(), await db.generationWizardDraft.count({ where: { id: saved.id } })]).toEqual([0, 1]);

    // Pressed twice, and once more after a lost answer: one batch, and the draft goes with it.
    const seen = { id: saved.id, seenAt: newer.updatedAt.toISOString() };
    const pressed = await Promise.all([1, 2, 3].map(() => startPageBatch(t.colleague, input, "zz-window-one", seen)));
    pressed.push(await startPageBatch(t.colleague, input, "zz-window-one", seen));
    expect(new Set(pressed.map(({ batchId }) => batchId)).size).toBe(1);
    expect([await made(), await db.generationWizardDraft.count({ where: { id: saved.id } })]).toEqual([1, 0]);
    // Another window of it, with another name of its batch or with other answers, makes nothing and takes nothing away.
    await expect(startPageBatch(t.colleague, input, "zz-window-two", seen)).rejects.toMatchObject({ kind: "gone" });
    await expect(startPageBatch(t.colleague, { ...input, masterValues: { note: "ZZ other" } }, "zz-window-one", seen)).rejects.toMatchObject({ kind: "gone" });
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id, deletedAt: null } })).toBe(1);
    expect(await findMadeFromDraft(t.colleague, saved.id)).toBe(pressed[0]!.items[0]!.documentId);
  }, 60_000);
});
