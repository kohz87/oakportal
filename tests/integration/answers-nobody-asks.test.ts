// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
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

// Regression, 28 Dec 2026: a code typed over the name of the auditor, or in a question, kept a batch from being made though its section was off and nothing asked for it.
it("an answer in a section that is off keeps nothing from being made, and is refused once its section is on", async () => {
  const t = await makeResolutionFixture("answers-nobody-asks");
  workspaces.push(t.workspaceId);
  const { id } = t.template;
  const { version } = await db.documentTemplate.findUniqueOrThrow({ where: { id } });
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const contentJson: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("top", "ZZ top", "required"), content: [line("Of {{company.name}}.")] }, { type: "oakSection", attrs: newSectionAttrs("more", "ZZ more", "on"), content: [line("Auditor {{company.auditorName}}, note {{zz_note}}.")] }] };
  await updateTemplate(t.ctx, id, { name: "ZZ UX TEST Letter", category: "RESOLUTION", pageSize: "A4", contentJson }, version, { allSections: true });
  const CODE = "see {{> zz-bank}} here";
  const answers = (isOn: boolean) => ({ templateIds: [id], own: { [t.company.id]: { [id]: { masterValues: { zz_note: CODE }, companyAnswers: { "company.auditorName": { text: CODE } } } } }, sections: { batch: {}, companies: { [t.company.id]: { [id]: { more: isOn } } } } });
  const told = async (isOn: boolean) => (await openSetupDocuments(t.ctx, { ...answers(isOn), companyId: t.company.id, open: [id] })).problems.map(({ key }) => key);
  expect(await told(true)).toEqual(["company.auditorName"]);
  expect(await told(false)).toEqual([]);

  const start = (isOn: boolean) => startGenerationBatch(t.ctx, { ...answers(isOn), companyIds: [t.company.id], fillDefaults: true });
  await expect(start(true)).rejects.toThrow("would print as it stands");
  const { batchId, items } = await start(false);
  const { status } = await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
  expect(status).toBe("GENERATED");
  const made = await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } });
  expect(made.content).not.toContain("zz-bank");

  // In the draft its answer waits too, and is looked at when the section is switched on there.
  const live = { doc: made.contentJson, state: made.liveState } as unknown as LiveDocument;
  expect(live.state.fields.zz_note?.value).toBe(CODE);
  const on = toggleSection(live, "more", true, "person");
  await expect(saveLiveDocument(t.ctx, { documentId: made.id, revision: made.revision, contentJson: on.doc, liveState: on.state })).rejects.toThrow("would print as it stands");
}, 60_000);
