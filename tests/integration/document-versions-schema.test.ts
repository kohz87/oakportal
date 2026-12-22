import "./load-test-env";
import { deepStrictEqual } from "node:assert";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { liveStateSchema } from "@/lib/live-doc/live-state-schema";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { storeFile } from "@/lib/storage/store-file";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { discardReplacedDocx } from "@/server/generation/discard-replaced-docx";
import { discardStoredFile } from "@/server/vault/discard-stored-file";
import { liveStates } from "../helpers/live-doc-arbitraries";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { loadTestDb } from "./helpers/test-db";
holdFixtureLock();

// The version tables, the directors' fees and the live-document columns: what the database refuses, what goes with what, and that a
// backup carries all of it. Made-up "ZZ UX TEST" data only.
const FULL = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"]] as [string, "READ" | "CREATE" | "UPDATE"][];
const bytesOf = (text: string) => new TextEncoder().encode(text);
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const YEAR_END = new Date("2025-12-31T00:00:00.000Z");

let db: PrismaClient;
let storageDir = "";
let releaseMutex: () => Promise<void>;
const workspaces: string[] = [];

async function seed(label: string) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(workspaceId, FULL);
  await makeMembership(user.id, workspaceId, role.id);
  const ctx: Ctx = personCtx(user.id, workspaceId, role.id);
  const base = { workspaceId, createdById: user.id };
  const company = await db.company.create({ data: { workspaceId, uen: "201912345K", name: "ZZ UX TEST Holdings" } });
  const template = await db.documentTemplate.create({ data: { ...base, name: "ZZ UX TEST Notice", content: "" } });
  const partial = await db.templatePartial.create({ data: { ...base, name: "zz-ux-test", content: "" } });
  const document = await db.generatedDocument.create({ data: { ...base, title: "ZZ UX TEST Minutes", content: "<p>New</p>", companyId: company.id } });
  return { workspaceId, ctx, userId: user.id, company, template, partial, document };
}
type Fixture = Awaited<ReturnType<typeof seed>>;

const templateVersion = (fx: Fixture, version: number, more: object = {}) => ({
  workspaceId: fx.workspaceId, templateId: fx.template.id, version, name: fx.template.name, category: "OTHER" as const, compositionType: "STANDARD" as const,
  pageSize: "A4" as const, content: "<p>Old</p>", reason: "saved", ...more,
});
const partialVersion = (fx: Fixture, version: number, more: object = {}) => ({
  workspaceId: fx.workspaceId, partialId: fx.partial.id, version, name: fx.partial.name, category: "OTHER" as const, content: "<p>Old</p>", reason: "published", ...more,
});
const documentVersion = (fx: Fixture, number: number, more: object = {}) => ({
  workspaceId: fx.workspaceId, documentId: fx.document.id, number, revision: number, reason: "saved", content: "<p>Old</p>", ...more,
});
const fee = (fx: Fixture, more: object = {}) => ({ workspaceId: fx.workspaceId, companyId: fx.company.id, financialYearEnd: YEAR_END, amountCents: 1_200_000n, currency: "SGD", ...more });

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-document-versions-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("versions and directors' fees in the database", () => {
  it("refuses a second row for the same version, number or year, and any link into another workspace", async () => {
    const a = await seed("versions-a");
    const b = await seed("versions-b");
    await db.documentTemplateVersion.create({ data: templateVersion(a, 1) });
    await db.templatePartialVersion.create({ data: partialVersion(a, 1) });
    await db.generatedDocumentVersion.create({ data: documentVersion(a, 1) });
    await db.companyDirectorFee.create({ data: fee(a) });
    await expect(db.documentTemplateVersion.create({ data: templateVersion(a, 1) })).rejects.toMatchObject({ code: "P2002" });
    await expect(db.templatePartialVersion.create({ data: partialVersion(a, 1) })).rejects.toMatchObject({ code: "P2002" });
    await expect(db.generatedDocumentVersion.create({ data: documentVersion(a, 1) })).rejects.toMatchObject({ code: "P2002" });
    await expect(db.companyDirectorFee.create({ data: fee(a) })).rejects.toMatchObject({ code: "P2002" });

    const foreign = { workspaceId: b.workspaceId };
    const file = await storeFile(b.ctx, { name: "zz.pdf", mimeType: "application/pdf", bytes: bytesOf("b") });
    await expect(db.documentTemplateVersion.create({ data: templateVersion(a, 2, foreign) })).rejects.toMatchObject({ code: "P2003" });
    await expect(db.templatePartialVersion.create({ data: partialVersion(a, 2, foreign) })).rejects.toMatchObject({ code: "P2003" });
    await expect(db.generatedDocumentVersion.create({ data: documentVersion(a, 2, foreign) })).rejects.toMatchObject({ code: "P2003" });
    await expect(db.generatedDocumentVersion.create({ data: documentVersion(a, 2, { pdfFileId: file.id }) })).rejects.toMatchObject({ code: "P2003" });
    await expect(db.companyDirectorFee.create({ data: fee(a, foreign) })).rejects.toMatchObject({ code: "P2003" });

    expect(await getScopedDb(b.ctx).documentTemplateVersion.count()).toBe(0);
    expect(await getScopedDb(b.ctx).templatePartialVersion.count()).toBe(0);
    expect(await getScopedDb(b.ctx).generatedDocumentVersion.count()).toBe(0);
    expect(await getScopedDb(b.ctx).companyDirectorFee.count()).toBe(0);
    expect(await getScopedDb(a.ctx).companyDirectorFee.count()).toBe(1);
  });

  it("versions and fees go with their template, clause, document and company", async () => {
    const fx = await seed("versions-cascade");
    const file = await storeFile(fx.ctx, { name: "zz.docx", mimeType: "application/zip", bytes: bytesOf("kept") });
    await db.documentTemplateVersion.create({ data: templateVersion(fx, 1) });
    await db.templatePartialVersion.create({ data: partialVersion(fx, 1) });
    await db.generatedDocumentVersion.create({ data: documentVersion(fx, 1, { docxFileId: file.id }) });
    await db.companyDirectorFee.create({ data: fee(fx) });
    const where = { workspaceId: fx.workspaceId };
    await db.generatedDocument.deleteMany({ where });
    await db.documentTemplate.deleteMany({ where });
    await db.templatePartial.deleteMany({ where });
    await db.company.deleteMany({ where });
    const left = await Promise.all([db.documentTemplateVersion.count({ where }), db.templatePartialVersion.count({ where }), db.generatedDocumentVersion.count({ where }), db.companyDirectorFee.count({ where })]);
    expect(left).toEqual([0, 0, 0, 0]);
    // Nothing names the file any more, so it can go too.
    await discardReplacedDocx(fx.ctx, file.id);
    expect(await getStorageProvider().exists(file.storageKey)).toBe(false);
  });

  // Regression: discardStoredFile removed the bytes even when the row could not be deleted, leaving a version that names a missing file.
  it("a file a version names keeps its row and its bytes, whichever clean-up is asked to remove it", async () => {
    const fx = await seed("versions-files");
    const docx = await storeFile(fx.ctx, { name: "zz.docx", mimeType: "application/zip", bytes: bytesOf("word") });
    const pdf = await storeFile(fx.ctx, { name: "zz.pdf", mimeType: "application/pdf", bytes: bytesOf("pdf") });
    await db.generatedDocumentVersion.create({ data: documentVersion(fx, 1, { docxFileId: docx.id, pdfFileId: pdf.id }) });
    for (const file of [docx, pdf]) {
      await discardReplacedDocx(fx.ctx, file.id);
      await discardStoredFile(fx.ctx, file);
      expect(await db.storedFile.count({ where: { id: file.id } })).toBe(1);
      expect(await getStorageProvider().exists(file.storageKey)).toBe(true);
    }
    await db.generatedDocumentVersion.deleteMany({ where: { workspaceId: fx.workspaceId } });
    await discardStoredFile(fx.ctx, pdf);
    expect(await getStorageProvider().exists(pdf.storageKey)).toBe(false);
  });

  it("a live state comes back from the database the same, though Postgres sorts its keys", async () => {
    const fx = await seed("versions-live");
    const scoped = getScopedDb(fx.ctx);
    await fc.assert(
      fc.asyncProperty(liveStates, async (state) => {
        const liveState = liveStateSchema.parse(JSON.parse(JSON.stringify(state)));
        await scoped.generatedDocument.updateMany({ where: { id: fx.document.id }, data: { liveState: liveState as Prisma.InputJsonValue } });
        const row = await scoped.generatedDocument.findFirstOrThrow({ where: { id: fx.document.id }, select: { liveState: true } });
        // Node's comparison: vitest's reads .constructor, which is a key a field may have.
        deepStrictEqual(liveStateSchema.parse(row.liveState), liveState);
      }),
      { numRuns: 40 },
    );
    // The counterexample behind sectionOrder: a longer key written first comes back last.
    const [row] = await db.$queryRaw<{ value: object }[]>`SELECT '{"section-b":1,"a":2}'::jsonb AS value`;
    expect(Object.keys(row!.value)).toEqual(["a", "section-b"]);
  });
});

describe("backup and restore", () => {
  it("carries versions, fees and the Word file only an old version points at, even when the person who saved is gone", async () => {
    const fx = await seed("versions-backup");
    const leaver = await makeUser({ name: "Daniel Ong" });
    const oldKey = fx.workspaceId + "/templates/oakdoc/assets/zz-old.docx";
    const provider = getStorageProvider();
    await provider.put(oldKey, bytesOf("old word file"));
    const oakDoc = { storageKey: oldKey, sha256: sha("old word file"), fileSize: 13 };
    const saved = { savedById: leaver.id };
    const file = await storeFile(fx.ctx, { name: "zz.docx", mimeType: "application/zip", bytes: bytesOf("document") });
    await db.documentTemplateVersion.create({ data: templateVersion(fx, 1, { ...saved, contentJson: { oakDoc }, resolutionPreset: { subject: "ZZ" }, details: { note: 1 } }) });
    await db.templatePartialVersion.create({ data: partialVersion(fx, 1, saved) });
    await db.generatedDocumentVersion.create({ data: documentVersion(fx, 1, { ...saved, docxFileId: file.id, summary: { fields: ["company.name"] } }) });
    await db.companyDirectorFee.create({ data: fee(fx, { createdById: leaver.id, amountCents: 9_007_199_254_740_993n }) });
    await db.generatedDocument.update({ where: { id: fx.document.id }, data: { pageSize: "LETTER", templateNameNote: "ZZ UX TEST Notice", signAnchors: [] } });
    const read = async () => {
      const args = { where: { workspaceId: fx.workspaceId } };
      return {
        templates: await db.documentTemplateVersion.findMany(args),
        partials: await db.templatePartialVersion.findMany(args),
        documents: await db.generatedDocumentVersion.findMany(args),
        fees: await db.companyDirectorFee.findMany(args),
        document: await db.generatedDocument.findUniqueOrThrow({ where: { id: fx.document.id } }),
      };
    };
    const before = await read();
    const backup = await createWorkspaceBackup(fx.ctx, { name: "ZZ UX TEST", backupType: "MANUAL" });
    expect(backup).toMatchObject({ status: "COMPLETED", errorMessage: null });

    await provider.remove(oldKey);
    await db.companyDirectorFee.updateMany({ where: { workspaceId: fx.workspaceId }, data: { amountCents: 1n } });
    await db.generatedDocumentVersion.deleteMany({ where: { workspaceId: fx.workspaceId } });
    await db.documentTemplateVersion.create({ data: templateVersion(fx, 2) });
    await db.user.delete({ where: { id: leaver.id } });
    await restoreWorkspaceBackup(fx.ctx, { backupId: backup.id, confirm: "RESTORE" });

    const nobody = <T extends object>(rows: T[], key: "savedById" | "createdById") => rows.map((row) => ({ ...row, [key]: null }));
    expect(await read()).toEqual({
      templates: nobody(before.templates, "savedById"),
      partials: nobody(before.partials, "savedById"),
      documents: nobody(before.documents, "savedById"),
      fees: nobody(before.fees, "createdById"),
      document: before.document,
    });
    expect(Buffer.from(await provider.get(oldKey)).toString()).toBe("old word file");
  }, 120_000);
});
