import "./load-test-env";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sendActions, type SendAction } from "@/app/(staff)/documents/generate/_lib/send-actions";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { chromePath } from "@/lib/pdf/chrome-path";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { removeEnvelopeDocument } from "@/server/esigning/remove-envelope-document";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { remakeBatchDraft } from "@/server/generation/signing/remake-batch-draft";
import { sendBatchCompany } from "@/server/generation/signing/send-batch-company";
import { SendStop, type SendStopReason } from "@/server/generation/signing/send-stop";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

// Every stop the server can give, brought about for real, and got past with an action the page offers for it (sendActions).
describe.skipIf(!existsSync(chromePath()))("each stop of a send has a way on that succeeds", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-stop-key-" + ++run;
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);
  type Made = Awaited<ReturnType<typeof make>>;

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("send-signing-stops");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    delete process.env.OAK_SOFFICE;
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const paper = () => make([t.papers, t.minutes], [t.companies[0]!], key());
  const withWord = async () => {
    process.env.OAK_SOFFICE = "zz-no-soffice";
    const made = await make([t.papers, t.word], [t.companies[0]!], key(), { "custom.zz_reason": "ZZ" });
    delete process.env.OAK_SOFFICE;
    return made;
  };
  const lendPdf = async (made: Made) => {
    const { pdfFileId } = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.drafts[0]!.id } });
    await db.generatedDocument.update({ where: { id: made.drafts[1]!.id }, data: { pdfFileId } });
  };
  // Sent, or shown first and then sent as it was shown.
  const goes = async (args: ReturnType<typeof input>) => {
    let result = await sendBatchCompany(ctx, args);
    if (result.status === "changed") result = await sendBatchCompany(ctx, { ...args, seal: result.now!.seal });
    expect(result.status).toBe("sent");
  };
  // It waits there and says what is missing; settled there, it goes.
  const esign = async (args: ReturnType<typeof input>, made: Made) => {
    const { status, envelopeId } = await sendBatchCompany(ctx, { ...args, send: false });
    expect(status).toBe("draft");
    const { problems, warnings } = await validateEnvelopeForSend(ctx, { envelopeId });
    expect(problems.length + warnings.length).toBeGreaterThan(0);
    const word = made.items.find(({ templateId }) => templateId === t.word.id);
    if (word) {
      const row = (await envelopes())[0]!.documents.find((one) => one.generatedDocumentId === word.documentId)!;
      await removeEnvelopeDocument(ctx, { envelopeId, envelopeDocumentId: row.id });
      await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: word.documentId }, toRead: true });
    }
    expect((await sendEnvelope(ctx, { envelopeId })).links).toHaveLength(3);
  };
  const anew = async (args: ReturnType<typeof input>, made: Made, ids: string[]) => {
    const documents = { ...args.seal.documents };
    for (const id of ids) {
      const { documentId } = await remakeBatchDraft(ctx, { batchId: made.batchId, documentId: id });
      await makeDraftOnce(ctx, { batchId: made.batchId, itemId: made.items.find((item) => item.documentId === id)!.itemId });
      documents[documentId] = documents[id]!;
      delete documents[id];
    }
    // Made from the same answers and records, it is as the page showed it: nothing has to be looked at.
    expect((await sendBatchCompany(ctx, { ...args, seal: { ...args.seal, documents } })).status).toBe("sent");
    expect((await envelopes())[0]!.documents).toHaveLength(2);
  };

  type Case = { by: SendAction; make: () => Promise<Made>; breaks: (made: Made) => Promise<object | void>; on: (args: ReturnType<typeof input>, made: Made, ids: string[]) => Promise<void> };
  const live = async (id: string, value: string) => {
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    const state = doc.liveState as unknown as LiveDocument["state"];
    const field = { ...state.fields["company.registeredAddress"]!, value, source: "person" as const, sourceNote: null };
    await saveLiveDocument(t.full, { documentId: id, revision: doc.revision, contentJson: doc.contentJson, liveState: { ...state, fields: { ...state.fields, "company.registeredAddress": field } } });
  };
  const CASES: Record<SendStopReason, Case> = {
    blank: { by: "open", make: paper, breaks: async (made) => live(made.drafts[0]!.id, ""), on: async (args, made) => { await live(made.drafts[0]!.id, "9 ZZ Street"); await goes(args); } },
    gone: { by: "anew", make: paper, breaks: async (made) => void (await db.generatedDocument.update({ where: { id: made.drafts[1]!.id }, data: { deletedAt: new Date() } })), on: anew },
    file: {
      by: "anew",
      make: paper,
      breaks: async (made) => {
        const { pdfFileId } = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.drafts[1]!.id } });
        await rm(join(process.env.STORAGE_PATH!, (await db.storedFile.findUniqueOrThrow({ where: { id: pdfFileId! } })).storageKey));
      },
      on: anew,
    },
    purged: {
      by: "restart",
      make: paper,
      breaks: async (made) => {
        await db.generatedDocumentVersion.deleteMany({ where: { documentId: made.drafts[1]!.id } });
        await db.generatedDocument.delete({ where: { id: made.drafts[1]!.id } });
      },
      on: async () => goes(input(await paper(), 0, t.companies)),
    },
    // Opened in its editor, the document gets its PDF.
    unfinished: { by: "open", make: withWord, breaks: async (made) => ({ onlyToRead: [made.drafts[1]!.id] }), on: async (args, made) => { await lendPdf(made); await goes(args); } },
    places: { by: "esign", make: () => make([t.witnessed], [t.companies[0]!], key()), breaks: async () => undefined, on: esign },
    word: { by: "esign", make: withWord, breaks: lendPdf, on: esign },
    emails: { by: "emails", make: paper, breaks: async (made) => ({ signers: made.plans[0]!.signers.map((one) => ({ key: one.key, email: "" })) }), on: async (args, made) => goes({ ...args, signers: input(made, 0, t.companies).signers }) },
    // From Generated documents each of them can still be sent: none was finalised or lost.
    discarded: {
      by: "drafts",
      make: paper,
      breaks: async (made) => {
        const { envelopeId } = await sendBatchCompany(ctx, input(made, 0, t.companies, { send: false }));
        await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { deletedAt: new Date() } });
      },
      on: async () => expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id, deletedAt: null, status: "FINALIZED", pdfFileId: { not: null } } })).toBe(2),
    },
  };

  it.each(Object.entries(CASES) as [SendStopReason, Case][])("%s", async (reason, one) => {
    const made = await one.make();
    const args = { ...input(made, 0, t.companies), ...(await one.breaks(made)) };
    const stopped = await sendBatchCompany(ctx, args).then((result) => result, (err: unknown) => err);
    expect(stopped).toBeInstanceOf(SendStop);
    const { stop } = stopped as SendStop;
    expect(stop.reason).toBe(reason);
    expect(sendActions(reason)).toContain(one.by);
    expect((await db.esigningEnvelope.findMany({ where: { workspaceId: t.ws.id, status: { not: "DRAFT" } } }))).toEqual([]);
    await one.on(args, made, stop.documentIds);
  }, 120_000);
});
