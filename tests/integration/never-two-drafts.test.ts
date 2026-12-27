// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { listDocumentEnvelopes } from "@/server/generation/list-document-envelopes";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { loadDraftWorkflow } from "@/server/generation/workflow/load-draft-workflow";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

vi.mock("@/server/esigning/add-envelope-document", async (original) => {
  const real = await original<typeof import("@/server/esigning/add-envelope-document")>();
  return { addEnvelopeDocument: vi.fn(real.addEnvelopeDocument) };
});

// Invariant: a made document is in one draft envelope at most, whoever adds it and from where.
describe.skipIf(!existsSync(chromePath()))("a document and its draft envelopes", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let run = 0;
  const workspaces: string[] = [];
  const { make, input, envelopes } = signingBatchDriver(() => t.sender, () => t.ws.id);

  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("never-two-drafts");
    workspaces.push(t.ws.id);
  }, 60_000);
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  // The server stops before the second document is in: both are finalised, one is in the envelope.
  async function halfMade() {
    const made = await make([t.papers, t.minutes], [t.companies[0]!], "zz-two-drafts-" + ++run);
    const real = vi.mocked(addEnvelopeDocument).getMockImplementation()!;
    let calls = 0;
    vi.mocked(addEnvelopeDocument).mockImplementation(async (...args) => {
      if (++calls === 2) throw new Error("ZZ the server stopped");
      return real(...args);
    });
    await expect(makeBatchEnvelope(t.sender, input(made, 0, t.companies))).rejects.toThrow();
    vi.mocked(addEnvelopeDocument).mockImplementation(real);
    const [half] = await envelopes();
    return { made, half: half!, ids: made.drafts.map(({ id }) => id) };
  }
  const wizard = async (source: object) => {
    const { envelopeId } = await createEnvelopeDraft(t.sender, { title: "ZZ UX TEST Second", companyId: t.companies[0]!.id });
    return addEnvelopeDocument(t.sender, { envelopeId, source });
  };

  // Regression (S5): batchId is null then, and the page offered a new envelope.
  it("the page knows the half-made one for another person, and with a document of the batch in the recycle bin", async () => {
    const { ids, half } = await halfMade();
    const user = await makeUser({ name: "ZZ UX TEST Colleague" });
    const { roleId } = await db.membership.findFirstOrThrow({ where: { workspaceId: t.ws.id, userId: t.sender.userId! } });
    await makeMembership(user.id, t.ws.id, roleId!);
    const colleague = personCtx(user.id, t.ws.id, roleId!);
    for (const id of ids) {
      const { batchId, documents } = await loadDraftWorkflow(colleague, id);
      expect([batchId, documents.map((one) => [one.envelopeId, one.isHalf])]).toEqual([null, [[half.id, true], [half.id, true]]]);
      expect((await listDocumentEnvelopes(colleague, { documentId: id })).map((one) => [one.id, one.status])).toEqual([[half.id, "DRAFT"]]);
    }
    await db.generatedDocument.update({ where: { id: ids[1]! }, data: { deletedAt: new Date() } });
    const { batchId, documents } = await loadDraftWorkflow(t.sender, ids[0]!);
    expect([batchId, documents.map((one) => [one.id, one.envelopeId, one.isHalf])]).toEqual([null, [[ids[0], half.id, true]]]);
  }, 120_000);

  it("e-signing refuses one that is in a draft, or that a half-made one was begun for, by itself or by its PDF in the vault", async () => {
    const { ids, half } = await halfMade();
    for (const generatedDocumentId of ids) await expect(wizard({ kind: "GENERATED", generatedDocumentId })).rejects.toThrow("is in the draft envelope “" + half.title + "” already");
    const { metadata } = await db.generatedDocument.findUniqueOrThrow({ where: { id: ids[0]! } });
    const { vaultDocumentId } = metadata as { vaultDocumentId: string };
    expect(vaultDocumentId).toBeTruthy();
    await expect(wizard({ kind: "VAULT", vaultDocumentId })).rejects.toThrow("already");
    const links = await db.esigningEnvelopeDocument.findMany({ where: { workspaceId: t.ws.id } });
    expect(links.map(({ envelopeId }) => envelopeId)).toEqual([half.id]);
  }, 120_000);

  it("two people at the same moment, and a copy of an old envelope, cannot put it in a second draft; a closed envelope leaves it free", async () => {
    const made = await make([t.papers], [t.companies[0]!], "zz-two-drafts-" + ++run);
    const generatedDocumentId = made.drafts[0]!.id;
    await finaliseGeneratedDocument(t.sender, { documentId: generatedDocumentId });
    const tries = await Promise.allSettled([1, 2, 3].map(() => wizard({ kind: "GENERATED", generatedDocumentId })));
    expect(tries.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    const [first] = await db.esigningEnvelopeDocument.findMany({ where: { workspaceId: t.ws.id } });
    await db.esigningEnvelope.update({ where: { id: first!.envelopeId }, data: { status: "VOIDED" } });
    const { envelopeId } = await copyEnvelopeAsDraft(t.sender, { envelopeId: first!.envelopeId });
    await expect(copyEnvelopeAsDraft(t.sender, { envelopeId: first!.envelopeId })).rejects.toThrow("already");
    const drafts = await db.esigningEnvelopeDocument.findMany({ where: { generatedDocumentId, envelope: { status: "DRAFT" } } });
    expect(drafts.map((one) => one.envelopeId)).toEqual([envelopeId]);
  }, 120_000);

  // Regression (S8): each add read what a half-made one holds through a second connection while it held one, so 8 at once took all there are and all failed. This runs with 8 connections; the app has 10.
  it("any number at once: one gets it, the rest are told, and nobody waits for a connection", async () => {
    const made = await make([t.papers], [t.companies[0]!], "zz-two-drafts-" + ++run);
    const generatedDocumentId = made.drafts[0]!.id;
    await finaliseGeneratedDocument(t.sender, { documentId: generatedDocumentId });
    const drafts = [];
    for (let one = 0; one < 12; one += 1) drafts.push((await createEnvelopeDraft(t.sender, { title: "ZZ UX TEST Many", companyId: t.companies[0]!.id })).envelopeId);
    // As a signed-in person has it: the history needs no look at who they are.
    const sender = { ...t.sender, actorName: "ZZ UX TEST Sender" };
    const tries = await Promise.allSettled(drafts.map((envelopeId) => addEnvelopeDocument(sender, { envelopeId, source: { kind: "GENERATED", generatedDocumentId } })));
    expect(tries.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    for (const one of tries) if (one.status === "rejected") expect(String(one.reason)).toContain("already");
  }, 120_000);

  // Regression (S7): a copy locked only what came in as a made document, not as its PDF from the vault.
  it("an old envelope with the PDF from the vault, copied twice at the same moment, gives one draft", async () => {
    const made = await make([t.papers], [t.companies[0]!], "zz-two-drafts-" + ++run);
    const generatedDocumentId = made.drafts[0]!.id;
    await finaliseGeneratedDocument(t.sender, { documentId: generatedDocumentId });
    const { metadata } = await db.generatedDocument.findUniqueOrThrow({ where: { id: generatedDocumentId } });
    const { vaultDocumentId } = metadata as { vaultDocumentId: string };
    await wizard({ kind: "VAULT", vaultDocumentId });
    const { envelopeId } = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { workspaceId: t.ws.id, vaultDocumentId } });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
    for (let round = 0; round < 3; round += 1) {
      const tries = await Promise.allSettled([1, 2, 3].map(() => copyEnvelopeAsDraft(t.sender, { envelopeId })));
      expect(tries.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
      await db.esigningEnvelope.updateMany({ where: { workspaceId: t.ws.id, status: "DRAFT" }, data: { status: "VOIDED" } });
    }
  }, 120_000);
});
