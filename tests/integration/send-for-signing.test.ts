import "./load-test-env";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { chromePath } from "@/lib/pdf/chrome-path";
import { readStoredFile } from "@/lib/storage/read-file";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { maySendForSigning } from "@/server/generation/signing/may-send-for-signing";
import { readSetupSigners } from "@/server/generation/signing/read-setup-signers";
import { sendBatchCompany } from "@/server/generation/signing/send-batch-company";
import { signingBatchId } from "@/server/generation/signing/signing-batch-id";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";

vi.mock("@/server/esigning/add-envelope-document", async (original) => {
  const real = await original<typeof import("@/server/esigning/add-envelope-document")>();
  return { addEnvelopeDocument: vi.fn(real.addEnvelopeDocument) };
});

type Fixture = Awaited<ReturnType<typeof makeSigningBatchFixture>>;
type Ref = { id: string };

// The real Chrome, because where people sign is read from the printed page.
describe.skipIf(!existsSync(chromePath()))("a batch sent for signing", () => {
  let t: Fixture;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-send-key-" + ++run;

  beforeAll(async () => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("send-signing");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const read = (templates: Ref[], company: Ref) => openSetupDocuments(ctx, { templateIds: templates.map(({ id }) => id), templateVersions: {}, companyId: company.id, open: templates.map(({ id }) => id), sections: { batch: {}, companies: {} } });
  // As the page does it: each document is read, and the drafts are made from what the page shows.
  const make = async (templates: Ref[], companies: Ref[], sendKey: string) => {
    const plans = [];
    const shown = new Map<string, string>();
    for (const company of companies) {
      const { documents } = await read(templates, company);
      for (const one of documents) shown.set(company.id + one.templateId, JSON.stringify(one.live));
      plans.push(await readSetupSigners(ctx, { companyId: company.id, documents: documents.map((one) => ({ id: one.templateId, name: "ZZ " + one.templateId, shown: shown.get(company.id + one.templateId)! })) }));
    }
    const started = await startSigningBatch(ctx, { templateIds: templates.map(({ id }) => id), companyIds: companies.map(({ id }) => id), masterValues: {}, fillDefaults: true }, sendKey);
    for (const item of started.items) expect((await generateBatchItem(ctx, { batchId: started.batchId, itemId: item.itemId, shown: shown.get(item.companyId + item.templateId)! })).status).toBe("GENERATED");
    return { batchId: started.batchId, items: started.items, plans };
  };
  type Made = Awaited<ReturnType<typeof make>>;
  const input = (made: Made, at: number, companies: Ref[], more: object = {}) => ({ batchId: made.batchId, companyId: companies[at]!.id, signers: made.plans[at]!.signers.map(({ key: who, email }) => ({ key: who, email })), message: "ZZ please sign.", inTurn: false, remindEvery: null, send: true, ...more });
  const envelopes = () => db.esigningEnvelope.findMany({ where: { workspaceId: t.ws.id }, include: { recipients: { orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }] }, documents: { orderBy: { sortOrder: "asc" } }, fieldDefinitions: true }, orderBy: { createdAt: "asc" } });

  it("one envelope for each company takes all its documents, as they were made, to the people they name", async () => {
    const made = await make([t.papers, t.letter, t.minutes], t.companies, key());
    expect(made.plans.map(({ problems }) => problems)).toEqual([[], []]);
    expect(made.plans[0]!.documents.map(({ toRead }) => toRead)).toEqual([false, true, false]);
    expect(made.plans[0]!.signers.map(({ name, role, email, documentIds }) => ({ name, role, email, signs: documentIds.length })).sort((a, b) => a.name.localeCompare(b.name))).toEqual([
      { name: "ZZ Lim Wei", role: "Director", email: "zz.lim.wei@example.com", signs: 2 },
      { name: "ZZ Ong Mei", role: "Director", email: "zz.ong.mei@example.com", signs: 2 },
      { name: "ZZ Tan Siti", role: "Director", email: "zz.tan.siti@example.com", signs: 2 },
    ]);
    const first = await sendBatchCompany(ctx, input(made, 0, t.companies, { inTurn: true, remindEvery: 5, signers: made.plans[0]!.signers.map((one) => ({ key: one.key, email: one.name === "ZZ Lim Wei" ? "zz.other@example.com" : one.email })) }));
    const second = await sendBatchCompany(ctx, input(made, 1, t.companies));
    expect([first.status, second.status]).toEqual(["sent", "sent"]);

    const [one, two, ...none] = await envelopes();
    expect(none).toEqual([]);
    expect([one!.id, two!.id]).toEqual([first.envelopeId, second.envelopeId]);
    expect([one!.companyId, one!.signingOrder, two!.signingOrder, one!.deliveryMethod]).toEqual([t.companies[0]!.id, "SEQUENTIAL", "PARALLEL", "EMAIL"]);
    expect([one!.message, one!.reminderFrequencyDays, two!.reminderFrequencyDays]).toEqual(["ZZ please sign.", 5, null]);
    expect(one!.recipients.map(({ name, email }) => [name, email])).toEqual(made.plans[0]!.signers.map(({ name, email }) => [name, name === "ZZ Lim Wei" ? "zz.other@example.com" : email]));
    expect(two!.recipients.map(({ name }) => name)).toEqual(["ZZ Tan Siti"]);
    // What went out is what was made: the same documents in the same order, and the very same files.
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
    }
  }, 120_000);

  it("is never sent twice: pressed again, pressed at the same moment, a refresh and a second tab", async () => {
    const [company] = t.companies;
    const sendKey = key();
    const made = await make([t.papers], [company!], sendKey);
    const press = () => sendBatchCompany(ctx, input(made, 0, [company!]));
    const both = await Promise.allSettled([press(), press(), press()]);
    expect(both.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect((await press()).status).toBe("already");
    // Another tab, or the page after a refresh, has the same key.
    await expect(make([t.papers], [company!], sendKey)).rejects.toThrow(/already made for signing/);
    const other = key();
    const starts = await Promise.allSettled([1, 2, 3].map(() => startSigningBatch(ctx, { templateIds: [t.papers.id], companyIds: [company!.id], masterValues: {}, fillDefaults: true }, other)));
    expect(starts.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(await db.documentGenerationBatch.count({ where: { id: signingBatchId(ctx, other) } })).toBe(1);
    expect(await envelopes()).toHaveLength(1);
    expect(await db.esigningEmailDelivery.count({ where: { workspaceId: t.ws.id, attemptCount: { gt: 1 } } })).toBe(0);
  }, 120_000);

  it("one that stopped half way is finished by pressing again, in the same envelope and with no document twice", async () => {
    const made = await make([t.papers, t.minutes], [t.companies[0]!], key());
    const press = () => sendBatchCompany(ctx, input(made, 0, t.companies));
    const real = vi.mocked(addEnvelopeDocument).getMockImplementation()!;
    let calls = 0;
    vi.mocked(addEnvelopeDocument).mockImplementation(async (...args) => {
      calls += 1;
      if (calls === 2) throw new Error("ZZ the server stopped");
      return real(...args);
    });
    await expect(press()).rejects.toThrow("ZZ the server stopped");
    expect((await envelopes()).map(({ status, documents }) => [status, documents.length])).toEqual([["DRAFT", 1]]);
    vi.mocked(addEnvelopeDocument).mockImplementation(real);
    expect((await press()).status).toBe("sent");
    const [envelope, ...none] = await envelopes();
    expect(none).toEqual([]);
    expect(envelope!.documents.map(({ generatedDocumentId }) => generatedDocumentId)).toEqual(made.items.map(({ documentId }) => documentId));
  }, 120_000);

  it("refuses what is not settled, before anything is finalised or made: a wrong email, one address for two, other people than the documents name", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const base = input(made, 0, t.companies);
    const emails = (...all: string[]) => ({ ...base, signers: base.signers.map((one, at) => ({ ...one, email: all[at] ?? one.email })) });
    await expect(sendBatchCompany(ctx, emails("no address"))).rejects.toThrow(/Enter a valid email address/);
    await expect(sendBatchCompany(ctx, emails("zz.same@example.com", "ZZ.Same@example.com"))).rejects.toThrow(/zz\.same@example\.com|email/i);
    await expect(sendBatchCompany(ctx, { ...base, signers: base.signers.slice(1) })).rejects.toThrow(/Other people sign these documents/);
    await expect(sendBatchCompany(ctx, { ...base, signers: [...base.signers, { key: "officer:zz", email: "zz@example.com" }] })).rejects.toThrow(/Other people sign these documents/);
    expect(await envelopes()).toEqual([]);
    expect((await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id } })).map(({ status }) => status)).toEqual(["DRAFT"]);
  }, 120_000);

  it("a place nobody is named for is told beforehand and never sent; open in e-signing has the rest filled in", async () => {
    const made = await make([t.witnessed], [t.companies[0]!], key());
    expect(made.plans[0]!.problems).toEqual([expect.stringContaining("nobody is named where “Witness” signs.")]);
    await expect(sendBatchCompany(ctx, input(made, 0, t.companies))).rejects.toThrow(/nobody is named/);
    const signers = made.plans[0]!.signers.map((one, at) => ({ key: one.key, email: at === 0 ? "" : one.email }));
    const opened = await sendBatchCompany(ctx, input(made, 0, t.companies, { send: false, signers }));
    expect(opened.status).toBe("draft");
    const [envelope] = await envelopes();
    expect([envelope!.status, envelope!.documents.length, envelope!.recipients.length]).toEqual(["DRAFT", 1, 3]);
    expect(envelope!.recipients.map(({ email }) => email)).toEqual(signers.map(({ email }) => email || null));
    expect((await listUnassignedBlocks(ctx, envelope!.id)).map(({ who }) => who)).toEqual(["Witness"]);
  }, 120_000);

  it("a document with a blank is not sent, whatever the page says", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const draft = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.items[0]!.documentId } });
    const state = draft.liveState as unknown as LiveDocument["state"];
    const fields = { ...state.fields, "company.registeredAddress": { ...state.fields["company.registeredAddress"]!, value: "" } };
    await db.generatedDocument.update({ where: { id: draft.id }, data: { liveState: { ...state, fields } as object } });
    await expect(sendBatchCompany(ctx, input(made, 0, t.companies))).rejects.toThrow(/still has 1 blank\. Fill it in first\./);
    expect(await envelopes()).toEqual([]);
  }, 120_000);

  it("somebody without the right to send is not offered it and cannot do it; nor can another person send this one's batch", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    expect([await maySendForSigning(ctx), await maySendForSigning(t.full)]).toEqual([true, false]);
    await expect(sendBatchCompany(t.full, input(made, 0, t.companies))).rejects.toThrow();
    await db.documentGenerationBatch.update({ where: { id: made.batchId }, data: { createdById: t.full.userId! } });
    await expect(sendBatchCompany(ctx, input(made, 0, t.companies))).rejects.toThrow("These drafts were not found.");
    expect(await envelopes()).toEqual([]);
  }, 120_000);
});
