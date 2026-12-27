import "./load-test-env";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { envelopeActions, type EnvelopeAction } from "@/app/(staff)/documents/generate/_lib/envelope-actions";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { chromePath } from "@/lib/pdf/chrome-path";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { remakeBatchDraft } from "@/server/generation/signing/remake-batch-draft";
import { EnvelopeStop, type EnvelopeStopReason } from "@/server/generation/signing/envelope-stop";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

// Every stop the server can give, brought about for real, and got past with an action the page offers for it (envelopeActions).
describe.skipIf(!existsSync(chromePath()))("each stop on the way to an envelope has a way on that succeeds", () => {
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
  // Made, or shown first and then made as it was shown.
  const goes = async (args: ReturnType<typeof input>) => {
    let result = await makeBatchEnvelope(ctx, args);
    if (result.status === "changed") result = await makeBatchEnvelope(ctx, { ...args, seal: result.seal! });
    expect(result.status).toBe("ready");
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
    expect((await makeBatchEnvelope(ctx, { ...args, documentIds: Object.keys(documents), seal: { ...args.seal, documents } })).status).toBe("ready");
    expect((await envelopes())[0]!.documents).toHaveLength(2);
  };

  type Case = { by: EnvelopeAction; make: () => Promise<Made>; breaks: (made: Made) => Promise<void>; on: (args: ReturnType<typeof input>, made: Made, ids: string[]) => Promise<void> };
  const live = async (id: string, value: string) => {
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    const state = doc.liveState as unknown as LiveDocument["state"];
    const field = { ...state.fields["company.registeredAddress"]!, value, source: "person" as const, sourceNote: null };
    await saveLiveDocument(t.full, { documentId: id, revision: doc.revision, contentJson: doc.contentJson, liveState: { ...state, fields: { ...state.fields, "company.registeredAddress": field } } });
  };
  const CASES: Record<EnvelopeStopReason, Case> = {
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
    unfinished: { by: "open", make: withWord, breaks: async () => undefined, on: async (args, made) => { await lendPdf(made); await goes(args); } },
    // Three directors sign, and those who always get a copy take the other places. Harbour Kite has one director.
    crowded: {
      by: "restart",
      make: paper,
      breaks: async () => void (await db.workspace.update({ where: { id: t.ws.id }, data: { esigningCcEmails: Array.from({ length: 48 }, (_, at) => "zz.copy" + at + "@example.com") } })),
      on: async () => goes(input(await make([t.papers], [t.companies[1]!], key()), 0, [t.companies[1]!])),
    },
    // Made for an agreement that is cancelled before the envelope is.
    cancelled: {
      by: "restart",
      make: paper,
      breaks: async (made) => {
        const company = t.companies[0]!;
        const letter = await db.generatedDocument.create({ data: { workspaceId: t.ws.id, companyId: company.id, title: "ZZ UX TEST Letter", content: "", placeholderData: {}, createdById: ctx.userId!, status: "DRAFT" } });
        const agreement = await db.serviceAgreement.create({ data: { workspaceId: t.ws.id, generatedDocumentId: letter.id, primaryCompanyId: company.id, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status: "CANCELLED" } });
        const item = await db.documentGenerationBatchItem.findFirstOrThrow({ where: { generatedDocumentId: made.drafts[1]!.id } });
        await db.documentGenerationBatchItem.update({ where: { id: item.id }, data: { configuration: { ...(item.configuration as object), agreementId: agreement.id } } });
      },
      on: async () => goes(input(await paper(), 0, t.companies)),
    },
    // The first document was put in an envelope of its own in e-signing; taken out of it, it goes along.
    taken: {
      by: "again",
      make: paper,
      breaks: async (made) => {
        const { envelopeId } = await createEnvelopeDraft(ctx, { title: "ZZ UX TEST Other envelope", companyId: t.companies[0]!.id });
        await db.esigningEnvelopeDocument.create({ data: { workspaceId: t.ws.id, envelopeId, sourceKind: "GENERATED", generatedDocumentId: made.drafts[0]!.id, fileName: "ZZ.pdf", originalHash: "zz", pageCount: 1, sortOrder: 0, fileSize: 1 } });
      },
      on: async (args) => { await db.esigningEnvelopeDocument.deleteMany({ where: { workspaceId: t.ws.id } }); await goes(args); },
    },
  };

  it.each(Object.entries(CASES) as [EnvelopeStopReason, Case][])("%s", async (reason, one) => {
    const made = await one.make();
    await one.breaks(made);
    const args = input(made, 0, t.companies);
    const stopped = await makeBatchEnvelope(ctx, args).then((result) => result, (err: unknown) => err);
    expect(stopped).toBeInstanceOf(EnvelopeStop);
    const { stop } = stopped as EnvelopeStop;
    expect(stop.reason).toBe(reason);
    expect(envelopeActions(reason)).toContain(one.by);
    // It stops before anything is finalised.
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id, status: "FINALIZED" } })).toBe(0);
    expect((await db.esigningEnvelope.findMany({ where: { workspaceId: t.ws.id, status: { not: "DRAFT" } } }))).toEqual([]);
    await one.on(args, made, stop.documentIds);
  }, 120_000);
});
