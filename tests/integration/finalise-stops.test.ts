// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { openPointsText } from "@/lib/live-doc/open-points-text";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { loadPreparedOpen } from "@/server/automations/load-prepared-open";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { loadOpenPoints } from "@/server/generation/load-open-points";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { runBulkGeneratedDocuments } from "@/server/generation/run-bulk-generated-documents";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { loadDraftWorkflow } from "@/server/generation/workflow/load-draft-workflow";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { markOldConversion } from "./helpers/mark-old-conversion";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => (await import("./helpers/make-pdf-bytes")).makePdfBytes(["ZZ UX TEST"]) }));

let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
let s: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeSigningBatchFixture("finalise-stops");
  s = await makeScopeFixture("finalise-stops-scope");
}, 60_000);
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.ws.id);
  if (s) await deleteTestWorkspace(db, s.workspaceId);
});
const driver = signingBatchDriver(() => t.sender, () => t.ws.id);

// Its envelope, once the person took it as it is now.
async function envelope(made: Awaited<ReturnType<typeof driver.make>>, company: { id: string }) {
  const input = driver.input(made, 0, [company]);
  const first = await makeBatchEnvelope(t.sender, input);
  return first.seal ? makeBatchEnvelope(t.sender, { ...input, seal: first.seal }) : first;
}
// Every road that looks at a made draft of a batch, with what it says.
async function everywhere(made: Awaited<ReturnType<typeof driver.make>>, company: { id: string }) {
  const documentId = made.drafts[0]!.id;
  const [bulk] = await runBulkGeneratedDocuments(t.sender, { action: "finalise", documentIds: [documentId] });
  const failure = (run: Promise<unknown>) => run.then(() => "done", (err: Error) => err.message);
  return {
    finalise: await failure(finaliseGeneratedDocument(t.sender, { documentId })),
    bulk: (bulk as { reason?: string }).reason,
    envelope: await failure(envelope(made, company)),
    run: (await loadPreparedOpen(t.sender, [documentId])).get(documentId),
    again: (await makeDraftOnce(t.sender, { batchId: made.batchId, itemId: made.items[0]!.itemId })).message,
    toDo: (await loadDraftWorkflow(t.sender, documentId)).documents[0]!.toDo,
    page: (await getEditableDocument(t.sender, { documentId })).stops,
  };
}

describe("what keeps a made draft from being finalised (integration)", () => {
  // Regression of the join: Finalise and e-signing knew it, and the page of the draft, an automation's run and the count of what is open said that it was complete.
  it.each(["partial", "section"])("a section that was missing is said once, in the same words, on every road, and quoted as the text has it: %s", async (word) => {
    const company = t.companies[0]!;
    const made = await driver.make([t.minutes], [company], "zz-stops-missing-" + word);
    const { id, title, content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.drafts[0]!.id } });
    await db.generatedDocument.update({ where: { id }, data: { content: content + "<p>[missing " + word + ": zz-foot]</p>" } });
    const said = await everywhere(made, company);
    const reason = "“zz-foot” was missing when " + title + " was made: its text says “[missing " + word + ": zz-foot]”. Write the wording in its place, or make the document again.";
    expect(said).toMatchObject({ finalise: reason, run: reason, again: reason, toDo: 1, page: [reason] });
    for (const one of [said.bulk, said.envelope]) expect(one!.split(reason)).toHaveLength(2);
  }, 90_000);

  it("dates of an old template that nobody has seen put right are said once, and the page shows them itself", async () => {
    const company = t.companies[1]!;
    const words = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
    const { value: old } = await createTemplate(t.maker, { name: "ZZ UX TEST Old dates", category: "LETTER", pageSize: "A4", contentJson: { type: "doc", content: [words("this {{resolution.date}} day of {{resolution.date}}, {{resolution.date}}")] } });
    await markOldConversion(old.id);
    const made = await driver.make([old], [company], "zz-stops-repair", { "resolution.date": "2026-12-23" });
    // As an older Oakportal made it: the date whole in each of its parts.
    const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.drafts[0]!.id } });
    expect(row.content).toContain("December");
    const contentJson = JSON.parse(JSON.stringify(row.contentJson).replace(/,?"marks":\[\{"type":"fieldLook"[^\]]*\]/g, "")) as Prisma.InputJsonObject;
    await db.generatedDocument.update({ where: { id: row.id }, data: { contentJson } });
    const said = await everywhere(made, company);
    expect(said.finalise).toBe("Open " + row.title + " first. Its template came from Word with a mistake in how it printed dates or resolutions. The draft opens with this put right: read it and save it, then finalise.");
    expect(said).toMatchObject({ run: said.finalise, again: said.finalise, toDo: 1, page: [] });
    expect((await getEditableDocument(t.sender, { documentId: row.id })).repaired).toBe(true);
  }, 90_000);

  it("a scope of work that did not print is no blank to fill in, and is said once", async () => {
    await s.written("ZZ Work in {{service.fields.ya}}");
    const { agreementId, letterId, letter } = await s.drafted();
    await generateEngagementLetter(s.ctx, { agreementId });
    const { content, liveState } = await letter();
    const gap = '<span class="tpl-missing">{{service.fields.ya}}</span>';
    const state = JSON.parse(JSON.stringify(liveState)) as { agreement: { services: { html: string }[] } };
    for (const service of state.agreement.services) service.html = service.html.replace("2026", gap);
    await db.generatedDocument.update({ where: { id: letterId }, data: { content: content.replace("ZZ Work in 2026", "ZZ Work in " + gap), liveState: state as unknown as Prisma.InputJsonValue } });
    const open = (await loadOpenPoints(s.ctx, [letterId])).get(letterId)!;
    expect(open).toMatchObject({ blanks: 0, stops: [expect.stringContaining("that is not complete. Make it again from its agreement")] });
    expect((await getEditableDocument(s.ctx, { documentId: letterId })).stops).toEqual(open.stops);
    await expect(finaliseGeneratedDocument(s.ctx, { documentId: letterId })).rejects.toThrow(openPointsText(open));
  }, 60_000);
});
