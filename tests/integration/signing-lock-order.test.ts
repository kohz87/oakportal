// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { applySendEnvelope } from "@/server/intake/appliers/apply-send-envelope";
import { sendEnvelopeProposalTool } from "@/server/mcp/tools/send-envelope-proposal";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeDraftDocument } from "./helpers/make-draft-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

// Every print differs, so a changed document always has another fingerprint.
const prints = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/lib/pdf/html-to-pdf", async () => {
  const { makePdfBytes: bytesOf } = await import("./helpers/make-pdf-bytes");
  return { htmlToPdf: async () => bytesOf(["ZZ UX TEST printed copy " + ++prints.count]) };
});

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.example.com";
  staff = await makeVaultUser("sign-locks", [["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["generation", "READ"], ["generation", "UPDATE"], ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"]]);
});
afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
});

async function finalDocument() {
  const doc = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title: "ZZ UX TEST Minutes", pdf: await makePdfBytes(["ZZ UX TEST first copy"]) });
  await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
  return doc.id;
}
// A draft envelope that lacks nothing, with these documents in this order.
async function readyEnvelope(documentIds: string[], deliveryMethod: "SHARE_LINK" | "EMAIL" = "SHARE_LINK") {
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST", companyId: staff.company.id });
  const added: string[] = [];
  for (const generatedDocumentId of documentIds) added.push((await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId } })).envelopeDocumentId);
  const { recipients } = await setEnvelopeRecipients(staff.ctx, { envelopeId, signingOrder: "PARALLEL", recipients: [{ name: "ZZ UX TEST Signer", email: "signer@example.com", type: "SIGNER", documentIds: added }] });
  await setEnvelopeFields(staff.ctx, { envelopeId, fields: added.map((envelopeDocumentId) => ({ envelopeDocumentId, recipientId: recipients[0]!.id, type: "SIGNATURE", page: 1, x: 0.1, y: 0.8, width: 0.3, height: 0.05 })) });
  await setEnvelopeDelivery(staff.ctx, { envelopeId, deliveryMethod, expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: true, attachCertificate: true, saveToSharePoint: false });
  return envelopeId;
}
const unlock = (documentId: string) => unlockGeneratedDocument(staff.ctx, { documentId, reason: "ZZ again" });
const save = async (documentId: string) => {
  const { revision } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
  return updateDocumentContent(staff.ctx, { documentId, revision, html: "<p>ZZ UX TEST changed</p>" });
};
const finalise = (documentId: string) => finaliseGeneratedDocument(staff.ctx, { documentId });
const send = (_documentId: string, envelopeId: string) => sendEnvelope(staff.ctx, { envelopeId });
const steps = { save, unlock, finalise, send };
type Step = keyof typeof steps;
const NAMES = Object.keys(steps) as Step[];
const PAIRS = (["FINALIZED", "DRAFT"] as const).flatMap((from) => NAMES.flatMap((first) => NAMES.filter((name) => name !== first).map((second) => ({ from, first, second }))));

// How many sessions wait, directly or behind another, for this one.
async function waitingFor(holder: number): Promise<number> {
  const rows = await db.$queryRaw<{ pid: number; blockers: number[] }[]>`SELECT pid, pg_blocking_pids(pid) AS blockers FROM pg_stat_activity WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0`;
  const behind = new Set([holder]);
  for (let size = 0; size !== behind.size; ) {
    size = behind.size;
    for (const row of rows) if (row.blockers.some((pid) => behind.has(pid))) behind.add(row.pid);
  }
  return behind.size - 1;
}

// Runs the two while somebody else holds the document, so both have passed their early checks and queue in this order; then lets go.
async function race(documentId: string, runs: (() => Promise<unknown>)[]) {
  return db.$transaction(
    async (tx) => {
      const [held] = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid FROM "GeneratedDocument" WHERE "id" = ${documentId} FOR UPDATE`;
      let settled = 0;
      const results: Promise<PromiseSettledResult<unknown>>[] = [];
      for (const run of runs) {
        results.push(Promise.allSettled([run().finally(() => settled++)]).then(([result]) => result!));
        await vi.waitFor(async () => expect(settled + (await waitingFor(held!.pid))).toBeGreaterThanOrEqual(results.length), { timeout: 10_000, interval: 20 });
      }
      return { results };
    },
    { timeout: 30_000 },
  ).then(({ results }) => Promise.all(results));
}

describe("changing a document against sending it", () => {
  it.each(PAIRS)("from $from: $first, then $second, both at the lock", async ({ from, first, second }) => {
    const documentId = await finalDocument();
    const envelopeId = await readyEnvelope([documentId]);
    if (from === "DRAFT") await unlock(documentId);
    const results = await race(documentId, [first, second].map((name) => () => steps[name](documentId, envelopeId)));
    for (const result of results) {
      if (result.status === "rejected") expect(result.reason instanceof ConflictError || result.reason instanceof ValidationError, String(result.reason)).toBe(true);
    }
    const [document, envelope, added] = [
      await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } }),
      await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } }),
      await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId } }),
    ];
    // Whatever went first, what is out for signing is the final document, and the very PDF that was added.
    if (envelope.status !== "DRAFT") {
      const pdf = await db.storedFile.findUniqueOrThrow({ where: { id: document.pdfFileId! } });
      expect([envelope.status, document.status, pdf.sha256]).toEqual(["SENT", "FINALIZED", added.originalHash]);
    }
    const sent = [first, second].indexOf("send");
    if (sent >= 0) expect(envelope.status).toBe(results[sent]!.status === "fulfilled" ? "SENT" : "DRAFT");
    // From a final document the first of unlock and send wins, and the other is told.
    if (from === "FINALIZED" && [first, second].every((name) => name === "send" || name === "unlock")) expect(results.map((result) => result.status)).toEqual(["fulfilled", "rejected"]);
  }, 60_000);

  const problemOf = async (envelopeId: string) => (await validateEnvelopeForSend(staff.ctx, { envelopeId })).problems.map((one) => one.message).join(" ");
  const pdfOf = async (documentId: string) => (await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId }, include: { pdfFile: true } })).pdfFile!;
  // The PDF is another one and no envelope was brought up to date, as for a change made before drafts were.
  const swapPdf = async (documentId: string) => db.storedFile.update({ where: { id: (await pdfOf(documentId)).id }, data: { sha256: "0".repeat(64) } });
  const CHANGED = "was changed after it was added. Take it out of this envelope, add it again and place its fields.";

  it("a draft envelope takes the new PDF of a document changed and finalised again, and can be sent", async () => {
    const documentId = await finalDocument();
    const envelopeId = await readyEnvelope([documentId]);
    const before = (await pdfOf(documentId)).sha256;
    expect(await problemOf(envelopeId)).toBe("");
    await unlock(documentId);
    expect(await problemOf(envelopeId)).toContain("is a draft again. Finalise it before sending.");
    await save(documentId);
    await finalise(documentId);
    const after = (await pdfOf(documentId)).sha256;
    expect(after).not.toBe(before);
    expect((await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId } })).originalHash).toBe(after);
    expect(await problemOf(envelopeId)).toBe("");
    await send(documentId, envelopeId);
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("SENT");
  }, 60_000);

  // Regression: the status alone was checked, so signers got a link to a PDF that no longer matched its fingerprint.
  it("a PDF that is not the one added is refused early, in words that say what to do", async () => {
    const documentId = await finalDocument();
    const envelopeId = await readyEnvelope([documentId]);
    await swapPdf(documentId);
    expect(await problemOf(envelopeId)).toContain(CHANGED);
    await expect(send(documentId, envelopeId)).rejects.toThrow(CHANGED);
  }, 60_000);

  async function proposedSend() {
    const documentId = await finalDocument();
    const envelopeId = await readyEnvelope([documentId], "EMAIL");
    const agent = { ...staff.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "ZZ UX TEST Agent" };
    const propose = () => sendEnvelopeProposalTool.run(agent, { envelopeId });
    const { proposalId } = (await propose()) as { proposalId: string };
    const approve = async () => applySendEnvelope(staff.ctx, await db.proposal.findUniqueOrThrow({ where: { id: proposalId } }), await db.proposalField.findMany({ where: { proposalId } }));
    const status = async () => (await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status;
    return { documentId, propose, approve, status };
  }

  it("the approval and the MCP tool give the same reason before anything is sent", async () => {
    const { documentId, propose, approve, status } = await proposedSend();
    await swapPdf(documentId);
    await expect(propose()).rejects.toThrow(CHANGED);
    await expect(approve()).rejects.toThrow(CHANGED);
    expect(await status()).toBe("DRAFT");
  }, 60_000);

  it("a send proposed for the old PDF is not carried out with the new one", async () => {
    const { documentId, approve, status } = await proposedSend();
    await unlock(documentId);
    await save(documentId);
    await finalise(documentId);
    await expect(approve()).rejects.toThrow("This envelope changed since the proposal. Propose sending it again.");
    expect(await status()).toBe("DRAFT");
  }, 60_000);

  it("two envelopes with the same documents in opposite order are sent at once without waiting for each other in a circle", async () => {
    const [one, two] = [await finalDocument(), await finalDocument()];
    for (let round = 0; round < 3; round++) {
      // Two drafts with one document are from before that was refused (assertInNoOtherDraft): the first is out of the way while the second is made.
      const first = await readyEnvelope([one, two]);
      await db.esigningEnvelope.update({ where: { id: first }, data: { status: "VOIDED" } });
      const envelopes = [first, await readyEnvelope([two, one])];
      await db.esigningEnvelope.update({ where: { id: first }, data: { status: "DRAFT" } });
      expect((await Promise.allSettled(envelopes.map((envelopeId) => send(one, envelopeId)))).map((result) => result.status)).toEqual(["fulfilled", "fulfilled"]);
    }
  }, 60_000);
});
