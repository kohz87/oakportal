// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { openPointsText } from "@/lib/live-doc/open-points-text";
import { loadPreparedOpen } from "@/server/automations/load-prepared-open";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { loadOpenPoints } from "@/server/generation/load-open-points";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { runBulkGeneratedDocuments } from "@/server/generation/run-bulk-generated-documents";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { loadDraftWorkflow } from "@/server/generation/workflow/load-draft-workflow";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { generateDocumentTool } from "@/server/mcp/tools/generate-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => (await import("./helpers/make-pdf-bytes")).makePdfBytes(["ZZ UX TEST"]) }));

const NOBODY = "Nobody is listed under Directors.";
let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
let empty: { id: string };
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeSigningBatchFixture("open-points");
  empty = await t.company("ZZ UX TEST Nobody Pte. Ltd.");
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.ws.id));
const driver = signingBatchDriver(() => t.sender, () => t.ws.id);

// Regression: the page said "Not complete: Nobody is listed", and Finalise, an envelope, a run and Score's tool said nothing.
describe("a draft with something open that is no blank (integration)", () => {
  it("is said to be open by the page, bulk Finalise, its envelope, an automation's run and Score, and is finalised only when what is open was confirmed", async () => {
    const made = await driver.make([t.minutes], [empty], "zz-open-points");
    const documentId = made.drafts[0]!.id;
    const again = await makeDraftOnce(t.sender, { batchId: made.batchId, itemId: made.items[0]!.itemId });
    expect(again.needs).toEqual([NOBODY]);
    expect((await loadDraftWorkflow(t.sender, documentId)).documents[0]!.toDo).toBe(1);
    expect(openPointsText((await loadOpenPoints(t.sender, [documentId])).get(documentId)!)).toBe(NOBODY);
    expect((await loadPreparedOpen(t.sender, [documentId])).get(documentId)).toBe(NOBODY);

    await expect(finaliseGeneratedDocument(t.sender, { documentId })).rejects.toMatchObject({ needs: [NOBODY] });
    await expect(finaliseGeneratedDocument(t.sender, { documentId, confirmed: ["Something else."] })).rejects.toThrow(NOBODY);
    const [bulk] = await runBulkGeneratedDocuments(t.sender, { action: "finalise", documentIds: [documentId] });
    expect(bulk).toMatchObject({ outcome: "refused", reason: expect.stringContaining(NOBODY) });
    await expect(makeBatchEnvelope(t.sender, driver.input(made, 0, [empty]))).rejects.toMatchObject({ message: expect.stringContaining(NOBODY), stop: { reason: "blank", documentIds: [documentId] } });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).status).toBe("DRAFT");

    await finaliseGeneratedDocument(t.sender, { documentId, confirmed: [NOBODY] });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.ws.id, action: "DOCUMENT_FINALISED", resourceId: documentId } });
    expect(audit.summary).toContain(NOBODY);
    expect((await loadPreparedOpen(t.sender, [documentId])).size).toBe(0);
    // Confirmed once is enough: its envelope is made of the finalised document.
    expect((await makeBatchEnvelope(t.sender, driver.input(made, 0, [empty]))).status).toBe("ready");
  }, 90_000);

  it("is told to Score by generate_document", async () => {
    await db.mcpToolSetting.create({ data: { workspaceId: t.ws.id, toolName: "generate_document", enabled: true } });
    const agent: Ctx = { ...t.sender, actor: "agent", channel: "mcp", actorName: "ZZ UX TEST agent" };
    const result = await runMcpTool({ ctx: agent, tool: generateDocumentTool, args: { templateId: t.minutes.id, companyId: empty.id }, scopes: ["generate_document"], tokenId: "zz-open-points" });
    expect(JSON.stringify(result.content)).toContain(NOBODY);
  }, 60_000);
});
