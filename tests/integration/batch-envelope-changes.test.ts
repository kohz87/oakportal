import "./load-test-env";
import { existsSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadOpenPlaces } from "@/app/(staff)/documents/esigning/new/_data/load-open-places";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { maySendForSigning } from "@/server/generation/signing/may-send-for-signing";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

// What goes into the envelope is what this person had on the screen last (docs/INVARIANTS.md): somebody else changes something between the making of the documents and of the envelope, or an answer
// is lost. The real Chrome, because where people sign is read from the printed page.
describe.skipIf(!existsSync(chromePath()))("the envelope of a batch after something changed", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-changed-key-" + ++run;
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("send-signing-changes");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    delete process.env.OAK_SOFFICE;
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const documents = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, deletedAt: null }, orderBy: { createdAt: "asc" } });
  // A colleague writes in a draft, as its own page saves it.
  const colleagueWrites = async (id: string) => {
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    const contentJson = JSON.parse(JSON.stringify(doc.contentJson).replace("the accounts be approved", "the company be sold")) as unknown;
    await saveLiveDocument(t.full, { documentId: id, revision: doc.revision, contentJson, liveState: doc.liveState });
  };

  it("a draft a colleague changed after it was made is not taken before it was looked at; then it is taken as it was shown", async () => {
    const made = await make([t.papers, t.minutes], [t.companies[0]!], key());
    const { id } = made.drafts[0]!;
    await colleagueWrites(id);
    const refused = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    expect(refused).toMatchObject({ status: "changed", changed: [{ id, title: made.drafts[0]!.title, what: ["the wording"] }] });
    expect(await envelopes()).toEqual([]);
    expect((await documents()).map(({ status }) => status)).toEqual(["DRAFT", "DRAFT"]);
    // Changed once more while it was being looked at: that is not what was shown either.
    await saveLiveDocument(t.full, await db.generatedDocument.findUniqueOrThrow({ where: { id } }).then((doc) => ({ documentId: id, revision: doc.revision, liveState: doc.liveState, contentJson: JSON.parse(JSON.stringify(doc.contentJson).replace("the company be sold", "the company be closed")) as unknown })));
    const second = await makeBatchEnvelope(ctx, input(made, 0, t.companies, { seal: refused.seal }));
    expect(second.status).toBe("changed");
    expect((await makeBatchEnvelope(ctx, input(made, 0, t.companies, { seal: second.seal }))).status).toBe("ready");
    expect((await documents())[0]!.content).toContain("the company be closed");
  }, 120_000);

  it("a draft that was renamed since is shown first too: the signers see its name", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    await renameGeneratedDocument(t.full, { documentId: made.drafts[0]!.id, title: "ZZ UX TEST Another name" });
    expect(await makeBatchEnvelope(ctx, input(made, 0, t.companies))).toMatchObject({ status: "changed", changed: [{ title: "ZZ UX TEST Another name", what: ["its name"] }] });
    expect(await envelopes()).toEqual([]);
  }, 120_000);

  it("an envelope changed in e-signing after it was made here is left as it is, and finished there", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const { envelopeId } = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const pdf = await PDFDocument.create();
    pdf.addPage();
    await addEnvelopeDocument(ctx, { envelopeId, toRead: true, source: { kind: "UPLOAD", file: { name: "ZZ private.pdf", type: "application/pdf", bytes: await pdf.save() } } } as never);
    const [before] = await envelopes();
    await setEnvelopeRecipients(ctx, { envelopeId, signingOrder: "PARALLEL", recipients: before!.recipients.map((one) => ({ id: one.id, name: one.name, email: one.email === "zz.lim.wei@example.com" ? "zz.corrected@example.com" : one.email, role: one.role, address: null, contactId: one.contactId, officerId: one.officerId, type: one.type, group: null, order: null, requiresAccessCode: one.name === "ZZ Ong Mei", documentIds: [] })) });
    const [changed] = await envelopes();
    expect(await makeBatchEnvelope(ctx, input(made, 0, t.companies))).toMatchObject({ status: "ready", notice: "", envelopeId });
    expect(await envelopes()).toEqual([changed]);
    // The same for one that never got complete, and that is said.
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: { leftByBatch: "zz as it was", madeByBatch: false } } });
    const half = await envelopes();
    expect(await makeBatchEnvelope(ctx, input(made, 0, t.companies))).toMatchObject({ status: "ready", envelopeId, notice: expect.stringContaining("is not complete yet") });
    expect(await envelopes()).toEqual(half);
  }, 120_000);

  const word = async (pdf: boolean) => {
    if (!pdf) process.env.OAK_SOFFICE = "zz-no-soffice";
    const made = await make([t.papers, t.word], [t.companies[0]!], key(), { "custom.zz_reason": "ZZ" });
    delete process.env.OAK_SOFFICE;
    return made;
  };
  // A PDF for the Word document, without needing LibreOffice for this test.
  const lendPdf = async () => {
    const [paper, other] = await documents();
    await db.generatedDocument.update({ where: { id: other!.id }, data: { pdfFileId: paper!.pdfFileId } });
  };

  it("a Word document, whose places to sign nobody knows, gets a box for everybody; the letter beside it none", async () => {
    process.env.OAK_SOFFICE = "zz-no-soffice";
    const made = await make([t.papers, t.word, t.letter], [t.companies[0]!], key(), { "custom.zz_reason": "ZZ" });
    delete process.env.OAK_SOFFICE;
    await lendPdf();
    const { envelopeId } = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const [envelope] = await envelopes();
    expect(envelope!.documents.map((one) => one.toRead ?? false)).toEqual([false, false, true]);
    const [paper, word, letter] = envelope!.documents.map(({ id }) => envelope!.fieldDefinitions.filter(({ type, documentId }) => type === "SIGNATURE" && documentId === id));
    expect([paper, word].map((all) => new Set(all!.map(({ recipientId }) => recipientId)).size)).toEqual([3, 3]);
    expect(letter).toEqual([]);
    // Those on its own blocks are known; the others were guessed, so somebody looks at them first.
    expect([paper!.every(({ anchorKey }) => anchorKey !== null), word!.every(({ anchorKey }) => anchorKey === null)]).toEqual([true, true]);
    expect(await loadOpenPlaces(ctx, envelopeId)).toEqual({ unsignedBlocks: false, guessed: true });
    expect(envelope!.metadata).toMatchObject({ placesWaiting: false, placesSuggested: true });
  }, 120_000);

  it("is finalised as a whole or not at all: one document without a PDF leaves the others drafts", async () => {
    const made = await word(false);
    await expect(makeBatchEnvelope(ctx, input(made, 0, t.companies))).rejects.toThrow(/needs a PDF/);
    expect((await documents()).map(({ status }) => status)).toEqual(["DRAFT", "DRAFT"]);
    expect(await db.document.count({ where: { workspaceId: t.ws.id } })).toBe(0);
  }, 120_000);

  it("is not offered to somebody who may not file in the vault, where finalised documents go", async () => {
    const role = await makeRole(t.ws.id, [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"], ["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"]]);
    const user = await makeUser({ name: "ZZ UX TEST No vault" });
    await makeMembership(user.id, t.ws.id, role.id);
    expect(await maySendForSigning(personCtx(user.id, t.ws.id, role.id))).toBe(false);
  });

  it("a draft made before its answer was lost is taken as it was made, not as somebody changed it since", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const { itemId } = made.items[0]!;
    const again = (shown?: string) => makeDraftOnce(ctx, { batchId: made.batchId, itemId, shown });
    const { liveState, contentJson } = (await documents())[0]!;
    // Not what the page shows now: nothing is made again.
    const [before] = await documents();
    expect(await again(JSON.stringify({ doc: contentJson, state: { ...(liveState as object), fields: {} } }))).toMatchObject({ status: "GENERATED" });
    expect((await documents())[0]).toEqual(before);
    await colleagueWrites(made.drafts[0]!.id);
    expect(await makeBatchEnvelope(ctx, input(made, 0, t.companies))).toMatchObject({ status: "changed" });
  }, 120_000);

  it("a batch whose start was lost is started again with other answers only while nothing of it was made", async () => {
    const start = (sendKey: string, companies: { id: string }[]) => startSigningBatch(ctx, { templateIds: [t.papers.id], companyIds: companies.map(({ id }) => id), masterValues: {}, fillDefaults: true }, sendKey);
    const sendKey = key();
    const first = await start(sendKey, t.companies);
    // The same again gives the same documents.
    expect(await start(sendKey, t.companies)).toEqual(first);
    // Another choice since: the untouched batch gives way, and its empty drafts with it.
    const second = await start(sendKey, [t.companies[0]!]);
    expect(second.batchId).not.toBe(first.batchId);
    expect((await documents()).map(({ id }) => id)).toEqual(second.items.map(({ documentId }) => documentId));
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id, deletedAt: { not: null }, discardedBySystem: false } })).toBe(0);
    await makeDraftOnce(ctx, { batchId: second.batchId, itemId: second.items[0]!.itemId });
    await expect(start(sendKey, t.companies)).rejects.toThrow(/already made/);
    expect(await start(sendKey, [t.companies[0]!])).toEqual(second);
  }, 120_000);
});
