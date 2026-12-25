import "./load-test-env";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { chromePath } from "@/lib/pdf/chrome-path";
import { readStoredFile } from "@/lib/storage/read-file";
import { loadOpenPlaces } from "@/app/(staff)/documents/esigning/new/_data/load-open-places";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { maySendForSigning } from "@/server/generation/signing/may-send-for-signing";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { signingBatchId } from "@/server/generation/signing/signing-batch-id";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";
import { loadCompanyPeople } from "@/server/generation/sources/load-company-people";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

vi.mock("@/server/esigning/add-envelope-document", async (original) => {
  const real = await original<typeof import("@/server/esigning/add-envelope-document")>();
  return { addEnvelopeDocument: vi.fn(real.addEnvelopeDocument) };
});

type Fixture = Awaited<ReturnType<typeof makeSigningBatchFixture>>;

// The real Chrome, because where people sign is read from the printed page.
describe.skipIf(!existsSync(chromePath()))("the draft envelopes of a batch", () => {
  let t: Fixture;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-envelope-key-" + ++run;

  beforeAll(async () => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("batch-envelope");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);

  it("one draft envelope for each company holds all its documents, as they were made, with the people they name", async () => {
    const made = await make([t.papers, t.letter, t.minutes], t.companies, key());
    const first = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const second = await makeBatchEnvelope(ctx, input(made, 1, t.companies));
    expect([first, second].map(({ status, notice }) => [status, notice])).toEqual([["ready", ""], ["ready", ""]]);

    const [one, two, ...none] = await envelopes();
    expect(none).toEqual([]);
    expect([one!.id, two!.id]).toEqual([first.envelopeId, second.envelopeId]);
    // It waits in e-signing: nothing went to anybody.
    expect([one!, two!].map(({ status, deliveryMethod }) => [status, deliveryMethod])).toEqual([["DRAFT", "EMAIL"], ["DRAFT", "EMAIL"]]);
    expect(await db.esigningEmailDelivery.count({ where: { workspaceId: t.ws.id } })).toBe(0);
    expect(one!.companyId).toBe(t.companies[0]!.id);
    expect(one!.recipients.map(({ name, role, email }) => ({ name, role, email })).sort((a, b) => a.name.localeCompare(b.name))).toEqual([
      { name: "ZZ Lim Wei", role: "Director", email: "zz.lim.wei@example.com" },
      { name: "ZZ Ong Mei", role: "Director", email: "zz.ong.mei@example.com" },
      { name: "ZZ Tan Siti", role: "Director", email: "zz.tan.siti@example.com" },
    ]);
    expect(two!.recipients.map(({ name }) => name)).toEqual(["ZZ Tan Siti"]);
    // The same documents in the same order, and the very same files.
    const drafts = await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id } });
    for (const [envelope, company] of [[one!, t.companies[0]!], [two!, t.companies[1]!]] as const) {
      const items = made.items.filter(({ companyId }) => companyId === company.id);
      expect(envelope.documents.map(({ generatedDocumentId }) => generatedDocumentId)).toEqual(items.map(({ documentId }) => documentId));
      expect(envelope.documents.map(({ toRead }) => toRead ?? false)).toEqual([false, true, false]);
      for (const row of envelope.documents) {
        const draft = drafts.find(({ id }) => id === row.generatedDocumentId)!;
        expect([draft.status, draft.companyId]).toEqual(["FINALIZED", company.id]);
        expect(row.originalHash).toBe(createHash("sha256").update((await readStoredFile(ctx, draft.pdfFileId!)).bytes).digest("hex"));
      }
      // Each signer has a place on each document that is signed, and none on the letter.
      const places = envelope.fieldDefinitions.filter(({ type }) => type === "SIGNATURE").map((field) => field.recipientId + "|" + envelope.documents.findIndex(({ id }) => id === field.documentId));
      expect(places.sort()).toEqual(envelope.recipients.flatMap(({ id }) => [id + "|0", id + "|2"]).sort());
      expect(await listUnassignedBlocks(ctx, envelope.id)).toEqual([]);
      expect(await loadOpenPlaces(ctx, envelope.id)).toEqual({ unsignedBlocks: false, guessed: false });
    }
  }, 120_000);

  it("is never made twice: pressed again, pressed at the same moment, a refresh and a second tab", async () => {
    const [company] = t.companies;
    const sendKey = key();
    const made = await make([t.papers], [company!], sendKey);
    const press = () => makeBatchEnvelope(ctx, input(made, 0, [company!]));
    const both = await Promise.allSettled([press(), press(), press()]);
    expect(both.filter(({ status }) => status === "fulfilled").length).toBeGreaterThan(0);
    const before = await envelopes();
    expect(before).toHaveLength(1);
    expect(await press()).toMatchObject({ status: "ready", envelopeId: before[0]!.id });
    // Another tab, or the page after a refresh, has the same key, and gets the same documents.
    const copy = await make([t.papers], [company!], sendKey);
    expect([copy.batchId, copy.drafts]).toEqual([made.batchId, made.drafts]);
    expect((await makeBatchEnvelope(ctx, input(copy, 0, [company!]))).status).toBe("ready");
    const other = key();
    const starts = await Promise.allSettled([1, 2, 3].map(() => startSigningBatch(ctx, { templateIds: [t.papers.id], companyIds: [company!.id], masterValues: {}, fillDefaults: true }, other)));
    expect(new Set(starts.map((one) => JSON.stringify(one.status === "fulfilled" ? one.value : null))).size).toBe(1);
    expect(await db.documentGenerationBatch.count({ where: { id: signingBatchId(ctx, other) } })).toBe(1);
    expect(await envelopes()).toEqual(before);
  }, 120_000);

  it("one that stopped half way is finished by pressing again, in the same envelope, under the names the documents have now", async () => {
    const made = await make([t.papers, t.minutes], [t.companies[0]!], key());
    const press = (seal?: object) => makeBatchEnvelope(ctx, input(made, 0, t.companies, seal ? { seal } : {}));
    const real = vi.mocked(addEnvelopeDocument).getMockImplementation()!;
    let calls = 0;
    vi.mocked(addEnvelopeDocument).mockImplementation(async (...args) => {
      calls += 1;
      if (calls === 2) throw new Error("ZZ the server stopped");
      return real(...args);
    });
    await expect(press()).rejects.toThrow("ZZ the server stopped");
    vi.mocked(addEnvelopeDocument).mockImplementation(real);
    expect((await envelopes()).map(({ status, documents }) => [status, documents.length])).toEqual([["DRAFT", 1]]);
    const title = "ZZ Sale of the whole company";
    await renameGeneratedDocument(t.full, { documentId: made.drafts[0]!.id, title }).catch(() => db.generatedDocument.update({ where: { id: made.drafts[0]!.id }, data: { title } }));
    const stopped = await press();
    expect(stopped).toMatchObject({ status: "changed", changed: [{ title, what: ["its name"] }] });
    expect((await press(stopped.seal!)).status).toBe("ready");
    const [envelope, ...none] = await envelopes();
    expect(none).toEqual([]);
    expect(envelope!.documents.map(({ generatedDocumentId }) => generatedDocumentId)).toEqual(made.items.map(({ documentId }) => documentId));
    expect([envelope!.title, envelope!.documents[0]!.fileName]).toEqual([title + " and 1 more", title + ".pdf"]);
    expect(envelope!.emailSubject).toContain(title);
    expect(envelope!.recipients).toHaveLength(3);
  }, 120_000);

  it("who signs is not as the page showed it: that is said, and nothing is finalised or made", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const base = input(made, 0, t.companies);
    const [first, ...rest] = Object.entries(base.seal.signers!).filter(([part]) => part.startsWith("signer "));
    const others = Object.fromEntries([...Object.entries(base.seal.signers!).filter(([part]) => !part.startsWith("signer ")), ...rest]);
    expect(await makeBatchEnvelope(ctx, { ...base, seal: { ...base.seal, signers: others } })).toMatchObject({ status: "changed", changed: [], signersChanged: [first![1].label] });
    expect(await envelopes()).toEqual([]);
    expect((await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id } })).map(({ status }) => status)).toEqual(["DRAFT"]);
  }, 120_000);

  it("a missing, wrong or shared email is left for e-signing to ask for, and a place nobody is named for too", async () => {
    const made = await make([t.witnessed], [t.companies[0]!], key());
    const contacts = await db.companyOfficer.findMany({ where: { workspaceId: t.ws.id, companyId: t.companies[0]!.id }, orderBy: { createdAt: "asc" } });
    for (const [at, value] of ["zz.same@example.com", "ZZ.Same@example.com", "no address"].entries()) await db.contactDetail.updateMany({ where: { contactId: contacts[at]!.contactId!, detailType: "EMAIL" }, data: { value } });
    const { envelopeId, status } = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    expect(status).toBe("ready");
    const [envelope] = await envelopes();
    expect([envelope!.status, envelope!.documents.length, envelope!.recipients.length]).toEqual(["DRAFT", 1, 3]);
    expect(envelope!.recipients.flatMap(({ email }) => email?.toLowerCase() ?? [])).toEqual(["zz.same@example.com"]);
    expect((await listUnassignedBlocks(ctx, envelopeId)).map(({ who }) => who)).toEqual(["Witness"]);
    expect(await loadOpenPlaces(ctx, envelopeId)).toEqual({ unsignedBlocks: true, guessed: false });
    // E-signing keeps its own warning before it is sent.
    expect((await validateEnvelopeForSend(ctx, { envelopeId })).warnings.filter((line) => line.includes("Witness"))).toHaveLength(1);
  }, 120_000);

  it("a Word document alone is signed by the people picked for it", async () => {
    const director = (await loadCompanyPeople(t.full, t.companies[0]!.id)).people.find(({ name }) => name === "ZZ Tan Siti")!;
    const word = await t.wordOf(["selectedDirector.name"], "ZZ UX TEST Word picked");
    process.env.OAK_SOFFICE = "zz-no-soffice";
    const paper = await make([t.papers], [t.companies[0]!], key());
    const made = await make([word], [t.companies[0]!], key(), {}, undefined, { selectedDirector: [director.key] });
    delete process.env.OAK_SOFFICE;
    const { pdfFileId } = await db.generatedDocument.findUniqueOrThrow({ where: { id: paper.drafts[0]!.id } });
    await db.generatedDocument.update({ where: { id: made.drafts[0]!.id }, data: { pdfFileId } });
    const { envelopeId } = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const [envelope] = await envelopes();
    expect(envelope!.recipients.map(({ name, email }) => [name, email])).toEqual([["ZZ Tan Siti", "zz.tan.siti@example.com"]]);
    expect(envelope!.fieldDefinitions.filter(({ type }) => type === "SIGNATURE").map(({ recipientId }) => recipientId)).toEqual([envelope!.recipients[0]!.id]);
    expect(await loadOpenPlaces(ctx, envelopeId)).toEqual({ unsignedBlocks: false, guessed: true });
  }, 120_000);

  it("a document with a blank is not put in one, whatever the page says", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const draft = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.items[0]!.documentId } });
    const state = draft.liveState as unknown as LiveDocument["state"];
    const fields = { ...state.fields, "company.registeredAddress": { ...state.fields["company.registeredAddress"]!, value: "" } };
    await db.generatedDocument.update({ where: { id: draft.id }, data: { liveState: { ...state, fields } as object } });
    for (const seal of [undefined, { documents: {}, signers: null }]) await expect(makeBatchEnvelope(ctx, input(made, 0, t.companies, seal ? { seal } : {}))).rejects.toThrow(/still has 1 blank\. Fill it in first\./);
    expect(await envelopes()).toEqual([]);
  }, 120_000);

  it("somebody without the right is not offered it and cannot do it; nor can another person use this one's batch", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    expect([await maySendForSigning(ctx), await maySendForSigning(t.full)]).toEqual([true, false]);
    await expect(makeBatchEnvelope(t.full, input(made, 0, t.companies))).rejects.toThrow();
    // Not because the batch is another's: their own is refused too, before anything is finalised.
    await db.documentGenerationBatch.update({ where: { id: made.batchId }, data: { createdById: t.full.userId! } });
    await expect(makeBatchEnvelope(t.full, input(made, 0, t.companies))).rejects.toThrow(PermissionError);
    expect((await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id } })).map(({ status }) => status)).toEqual(["DRAFT"]);
    await db.documentGenerationBatch.update({ where: { id: made.batchId }, data: { createdById: t.full.userId! } });
    await expect(makeBatchEnvelope(ctx, input(made, 0, t.companies))).rejects.toThrow("These drafts were not found.");
    expect(await envelopes()).toEqual([]);
  }, 120_000);
});
