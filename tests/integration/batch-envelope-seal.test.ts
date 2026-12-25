import "./load-test-env";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { getEnvelopeDocumentFile } from "@/server/esigning/get-envelope-document-file";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { SEND_RIGHTS } from "@/server/generation/signing/send-rights";
import { maySendForSigning } from "@/server/generation/signing/may-send-for-signing";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

// What happens at the last moment: after the seals were compared, before the first document is finalised.
const last = vi.hoisted(() => ({ moment: null as (() => Promise<unknown>) | null }));
vi.mock("@/server/generation/signing/assert-file-opens", async (original) => {
  const real = await original<typeof import("@/server/generation/signing/assert-file-opens")>();
  return {
    assertFileOpens: async (...args: Parameters<typeof real.assertFileOpens>) => {
      await real.assertFileOpens(...args);
      const now = last.moment;
      last.moment = null;
      await now?.();
    },
  };
});

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

// The seal (docs/INVARIANTS.md): the envelope takes only what the page's seal names, and keeps its files.
describe.skipIf(!existsSync(chromePath()))("the envelope of a batch holds what was sealed", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-seal-key-" + ++run;
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("send-signing-seal");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    delete process.env.OAK_SOFFICE;
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const drafts = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, deletedAt: null }, orderBy: { createdAt: "asc" } });
  const write = async (id: string, from: string, to: string) => {
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    await saveLiveDocument(t.full, { documentId: id, revision: doc.revision, liveState: doc.liveState, contentJson: JSON.parse(JSON.stringify(doc.contentJson).replace(from, to)) as unknown });
  };

  it("a Word document filled with other record values than the page read is shown first", async () => {
    process.env.OAK_SOFFICE = "zz-no-soffice";
    const made = await make([t.letter, t.minutes, t.word], [t.companies[0]!], key(), { "custom.zz_reason": "ZZ" }, () => db.companyOfficer.updateMany({ where: { workspaceId: t.ws.id }, data: { updatedAt: new Date() } }));
    const [paper, , word] = await drafts();
    await db.generatedDocument.update({ where: { id: word!.id }, data: { pdfFileId: paper!.pdfFileId } });
    expect((await makeBatchEnvelope(ctx, input(made, 0, t.companies))).status).toBe("ready");

    // The same, but the record changes after the page was read. Only the Word document prints the name here.
    await db.documentTemplate.update({ where: { id: t.minutes.id }, data: { contentJson: JSON.parse(JSON.stringify(t.minutes.contentJson).replace("Minutes of {{company.name}}", "ZZ minutes")) as object, version: { increment: 1 } } });
    const other = await make([t.minutes, t.word], [t.companies[1]!], key(), { "custom.zz_reason": "ZZ" }, () => db.company.update({ where: { id: t.companies[1]!.id }, data: { name: "ZZ UX TEST Changed Pte. Ltd." } }));
    delete process.env.OAK_SOFFICE;
    const id = other.drafts[1]!.id;
    await db.generatedDocument.update({ where: { id }, data: { pdfFileId: paper!.pdfFileId } });
    expect(await makeBatchEnvelope(ctx, input(other, 0, [t.companies[1]!]))).toMatchObject({ status: "changed", changed: [{ id }] });
    expect(await envelopes()).toHaveLength(1);
  }, 180_000);

  it("a name a colleague gave a draft after the start is shown first: after a lost answer, and in a second tab", async () => {
    const args = { templateIds: [t.papers.id], companyIds: [t.companies[0]!.id], masterValues: {}, fillDefaults: true };
    for (const lost of [true, false]) {
      const sendKey = key();
      const id = lost ? (await startSigningBatch(ctx, args, sendKey)).items[0]!.documentId : (await make([t.papers], [t.companies[0]!], sendKey)).drafts[0]!.id;
      await renameGeneratedDocument(t.full, { documentId: id, title: "ZZ Sale of the whole company" });
      const made = await make([t.papers], [t.companies[0]!], sendKey);
      expect(await makeBatchEnvelope(ctx, input(made, 0, t.companies))).toMatchObject({ status: "changed", changed: [{ id, title: "ZZ Sale of the whole company" }] });
    }
    expect(await envelopes()).toEqual([]);
  }, 120_000);

  it("a draft written in or renamed right after the comparison does not go; the next press shows it", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const { id } = made.drafts[0]!;
    const changes = [() => write(id, "the accounts be approved", "the company be sold"), () => renameGeneratedDocument(t.full, { documentId: id, title: "ZZ Sale of the whole company" })];
    let args = input(made, 0, t.companies);
    for (const change of changes) {
      last.moment = change;
      await expect(makeBatchEnvelope(ctx, args)).rejects.toThrow("was changed just now");
      expect(await envelopes()).toEqual([]);
      const { status, seal } = await makeBatchEnvelope(ctx, args);
      expect(status).toBe("changed");
      args = { ...args, seal: seal! };
    }
    expect((await makeBatchEnvelope(ctx, args)).status).toBe("ready");
  }, 120_000);

  it("a draft that is gone for good never leaves an envelope with one document less", async () => {
    const made = await make([t.papers, t.minutes], [t.companies[0]!], key());
    await db.generatedDocumentVersion.deleteMany({ where: { documentId: made.drafts[1]!.id } });
    await db.generatedDocument.delete({ where: { id: made.drafts[1]!.id } });
    await expect(makeBatchEnvelope(ctx, input(made, 0, t.companies))).rejects.toThrow(/deleted/);
    expect(await envelopes()).toEqual([]);
  }, 120_000);

  it("an envelope keeps showing the very file it was made with, whatever becomes of the draft", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const { envelopeId } = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const { id: envelopeDocumentId, originalHash } = (await envelopes())[0]!.documents[0]!;
    const read = async () => sha((await getEnvelopeDocumentFile(ctx, { envelopeId, envelopeDocumentId })).bytes);
    const { id } = made.drafts[0]!;
    expect(await read()).toBe(originalHash);
    await sendEnvelope(ctx, { envelopeId });
    await voidEnvelope(ctx, { envelopeId, reason: "ZZ wrong" });
    await unlockGeneratedDocument(t.full, { documentId: id, reason: "ZZ change" });
    await write(id, "the accounts be approved", "the company be sold");
    expect(await read()).toBe(originalHash);
    await db.generatedDocument.update({ where: { id }, data: { deletedAt: new Date() } });
    expect(await read()).toBe(originalHash);
    // Its file is gone: that is said, and no other is shown.
    const files = await db.storedFile.findMany({ where: { workspaceId: t.ws.id, sha256: originalHash } });
    await db.generatedDocumentVersion.updateMany({ where: { pdfFileId: { in: files.map((one) => one.id) } }, data: { pdfFileId: null } });
    await db.document.deleteMany({ where: { fileId: { in: files.map((one) => one.id) } } });
    await db.storedFile.deleteMany({ where: { id: { in: files.map((one) => one.id) } } });
    await expect(read()).rejects.toThrow(/no longer stored/);
  }, 120_000);

  it("the rights the step is offered for are all it takes, and without any one of them it is not offered", async () => {
    const person = async (rights: readonly (readonly [string, string])[]) => {
      const role = await makeRole(t.ws.id, rights.map(([module, action]): [string, PermissionAction] => [module, action.toUpperCase() as PermissionAction]));
      const user = await makeUser({ name: "ZZ UX TEST Rights" });
      await makeMembership(user.id, t.ws.id, role.id);
      return personCtx(user.id, t.ws.id, role.id);
    };
    ctx = await person(SEND_RIGHTS);
    expect(await maySendForSigning(ctx)).toBe(true);
    const made = await make([t.papers], [t.companies[0]!], key());
    // Who may not read contacts gets no address either: e-signing asks for each.
    expect((await makeBatchEnvelope(ctx, input(made, 0, t.companies))).status).toBe("ready");
    expect((await envelopes())[0]!.recipients.map(({ email }) => email)).toEqual([null, null, null]);
    for (const left of SEND_RIGHTS) expect(await maySendForSigning(await person(SEND_RIGHTS.filter((one) => one !== left)))).toBe(false);
  }, 120_000);

  it("every file is opened before the first document is finalised", async () => {
    const made = await make([t.papers, t.minutes], [t.companies[0]!], key());
    const { pdfFileId } = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.drafts[1]!.id } });
    const { storageKey } = await db.storedFile.findUniqueOrThrow({ where: { id: pdfFileId! } });
    await rm(join(process.env.STORAGE_PATH!, storageKey));
    await expect(makeBatchEnvelope(ctx, input(made, 0, t.companies))).rejects.toThrow();
    expect((await drafts()).map(({ status }) => status)).toEqual(["DRAFT", "DRAFT"]);
    expect(await db.document.count({ where: { workspaceId: t.ws.id } })).toBe(0);
  }, 120_000);

  it("one that is sent, voided, declined or expired is only shown the way to, with its status: nothing of it changes", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const press = () => makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const { envelopeId: id } = await press();
    for (const [status, said] of [["SENT", "Sent"], ["EXPIRED", "Expired"], ["DECLINED", "Declined"], ["VOIDED", "Voided"], ["COMPLETED", "Completed"]] as const) {
      await db.esigningEnvelope.update({ where: { id }, data: { status } });
      const before = await envelopes();
      expect(await press()).toMatchObject({ status: "ready", envelopeId: id, notice: "This envelope is not a draft any more. Its status is: " + said + "." });
      expect(await envelopes()).toEqual(before);
    }
  }, 120_000);
});
