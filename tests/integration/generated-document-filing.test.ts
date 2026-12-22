import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { getScopedDb } from "@/lib/db/scoped";
import { storeFile } from "@/lib/storage/store-file";
import { revertLetterToDraft } from "@/server/agreements/revert-letter-to-draft";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { lockFinalisedDocument } from "@/server/generation/lock-finalised-document";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { archiveGeneratedDocument } from "@/server/generation/archive-generated-document";
import { unarchiveGeneratedDocument } from "@/server/generation/unarchive-generated-document";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { claimFilingRows } from "@/server/sharepoint/filing/claim-filing-rows";
import { getDocumentFiling } from "@/server/sharepoint/filing/get-document-filing";
import { listSharePointFilings } from "@/server/sharepoint/filing/list-sharepoint-filings";
import { recordFilingFailure } from "@/server/sharepoint/filing/record-filing-failure";
import { resolveSharePointFiling } from "@/server/sharepoint/filing/resolve-sharepoint-filing";
import { retrySharePointFiling } from "@/server/sharepoint/filing/retry-sharepoint-filing";
import { runSharePointFilings } from "@/server/sharepoint/filing/run-sharepoint-filings";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeDraftDocument } from "./helpers/make-draft-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector, SHAREPOINT_VALUES } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"], ["generation", "UPDATE"], ["generation", "CREATE"], ["templates", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["esigning", "READ"], ["esigning", "UPDATE"], ["companies", "READ"], ["companies", "UPDATE"],
];
const COMPANY_FOLDER = "Kopi Lane Holdings Pte. Ltd";
const YEAR = String(singaporeParts(new Date()).year);
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
afterEach(() => {
  expectAllScripted();
  clearTokenCache();
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
}, 120_000);

// A workspace with SharePoint on and the company linked to a folder in a fake library (unless told not to).
async function setup(label: string, opts: { connector?: boolean; link?: boolean } = {}) {
  const staff = await makeVaultUser(label, GRANTS);
  workspaces.push(staff.workspaceId);
  if (opts.connector !== false) await makeSharePointConnector(staff.workspaceId);
  const { drive } = installFakeDrive();
  const companyFolder = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, COMPANY_FOLDER);
  if (opts.link !== false && opts.connector !== false) await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: companyFolder.id });
  return { staff, drive, companyFolder, system: makeSystemCtx(staff.workspaceId, "Generated filing test", []) };
}

const rowsOf = (workspaceId: string) => db.esigningSharePointFiling.findMany({ where: { workspaceId }, orderBy: { createdAt: "asc" } });

async function finalised(staff: Awaited<ReturnType<typeof setup>>["staff"], title: string, opts: { route?: string; company?: boolean; pdf?: Uint8Array } = {}) {
  const doc = await makeDraftDocument(staff.ctx, { companyId: opts.company === false ? null : staff.company.id, title, pdf: opts.pdf ?? (await makePdfBytes([title])), route: opts.route });
  await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
  return doc;
}

describe("queueing when a generated document is finalised", () => {
  it("queues one filing to the template's route, or Generated documents › year without one", async () => {
    const { staff, system, drive } = await setup("gf-queue");
    const routed = await finalised(staff, "Notice of AGM", { route: "Meetings/AGM" });
    const plain = await finalised(staff, "Board resolution");
    const rows = await rowsOf(staff.workspaceId);
    expect(rows).toHaveLength(2);
    const byDoc = (id: string) => rows.find((row) => row.generatedDocumentId === id)!;
    expect(byDoc(routed.id)).toMatchObject({ envelopeId: null, envelopeDocumentId: null, generatedRevision: 0, status: "PENDING", destinationKind: "INTENDED", routingReason: "TEMPLATE_ROUTE", intendedRelativePath: "Meetings/AGM", documentTitleSnapshot: "Notice of AGM" });
    expect(byDoc(plain.id)).toMatchObject({ routingReason: "NO_TEMPLATE_PATH", intendedRelativePath: "Generated documents/" + YEAR });
    const stored = await db.generatedDocument.findUniqueOrThrow({ where: { id: plain.id } });
    expect(byDoc(plain.id).sourceStoredFileId).toBe(stored.pdfFileId);
    expect(byDoc(plain.id).sourceSize).toBeGreaterThan(0);
    expect(await getDocumentFiling(staff.ctx, plain.id)).toEqual({ state: "waiting", webUrl: null });

    expect(await runSharePointFilings(system)).toEqual({ filed: 2, failed: 0 });
    const base = "Clients/" + COMPANY_FOLDER + "/";
    expect(drive.find(drive.folderAt(base + "Meetings/AGM")!.id, "Notice of AGM.pdf")).toBeDefined();
    expect(drive.find(drive.folderAt(base + "Generated documents/" + YEAR)!.id, "Board resolution.pdf")).toBeDefined();
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILED", resource: "generation", resourceId: plain.id } })).toBe(1);
    expect(await getDocumentFiling(staff.ctx, plain.id)).toMatchObject({ state: "filed" });
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
  });

  it("files into the default folder, and says why, when the template's route is not usable", async () => {
    const { staff } = await setup("gf-badroute");
    await finalised(staff, "Odd route", { route: "../Elsewhere" });
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ routingReason: "DESTINATION_PATH_INVALID", intendedRelativePath: "Generated documents/" + YEAR });
  });

  it("queues nothing without a company, without a linked folder, or with SharePoint off, and still finalises", async () => {
    const noCompany = await setup("gf-nocompany");
    const a = await finalised(noCompany.staff, "No company", { company: false });
    expect(await rowsOf(noCompany.staff.workspaceId)).toHaveLength(0);
    expect(await getDocumentFiling(noCompany.staff.ctx, a.id)).toBeNull();

    const noFolder = await setup("gf-nofolder", { link: false });
    await finalised(noFolder.staff, "No folder");
    expect(await rowsOf(noFolder.staff.workspaceId)).toHaveLength(0);

    const off = await setup("gf-off", { connector: false });
    const doc = await finalised(off.staff, "Switched off");
    expect(await rowsOf(off.staff.workspaceId)).toHaveLength(0);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).status).toBe("FINALIZED");

    const switchOff = await setup("gf-switch");
    await db.connector.updateMany({ where: { workspaceId: switchOff.staff.workspaceId }, data: { configEncrypted: encryptText(JSON.stringify({ ...SHAREPOINT_VALUES, sharePointEnabled: false })) } });
    await finalised(switchOff.staff, "Switch off");
    expect(await rowsOf(switchOff.staff.workspaceId)).toHaveLength(0);
  });

  it("never queues twice for one revision, and queues revision 1 after unlock and finalise again", async () => {
    const { staff } = await setup("gf-revision");
    const doc = await finalised(staff, "Revised letter");
    await expect(finaliseGeneratedDocument(staff.ctx, { documentId: doc.id })).rejects.toThrow();
    const [first] = await rowsOf(staff.workspaceId);
    const copy = { ...first!, id: undefined, createdAt: undefined, updatedAt: undefined };
    await db.esigningSharePointFiling.createMany({ data: [copy], skipDuplicates: true });
    await expect(db.esigningSharePointFiling.create({ data: copy })).rejects.toMatchObject({ code: "P2002" });
    expect(await rowsOf(staff.workspaceId)).toHaveLength(1);

    await unlockGeneratedDocument(staff.ctx, { documentId: doc.id, reason: "Client changed the wording" });
    await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
    const rows = await rowsOf(staff.workspaceId);
    expect(rows.map((row) => row.generatedRevision)).toEqual([0, 1]);
  });
});

describe("routes and signing", () => {
  it("copies the template's route onto the document at generation, so finalising files into it", async () => {
    const { staff } = await setup("gf-template-route");
    const template = await db.documentTemplate.create({ data: { workspaceId: staff.workspaceId, name: "Share transfer", content: "<p>x</p>", placeholders: [], createdById: staff.userId, sharePointRelativeFolderPath: "Deeds/Share transfers" } });
    const started = await startGenerationBatch(staff.ctx, { templateIds: [template.id], companyIds: [staff.company.id], masterValues: {} });
    const documentId = started.items[0]!.documentId;
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).sharePointRelativeFolderPathSnapshot).toBe("Deeds/Share transfers");
    const file = await storeFile(staff.ctx, { name: "x.pdf", mimeType: "application/pdf", bytes: await makePdfBytes(["x"]) });
    await db.generatedDocument.update({ where: { id: documentId }, data: { pdfFileId: file.id } });
    await finaliseGeneratedDocument(staff.ctx, { documentId });
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ routingReason: "TEMPLATE_ROUTE", intendedRelativePath: "Deeds/Share transfers" });
  });

  it("falls back to the template's own route for a draft made without a snapshot", async () => {
    const { staff } = await setup("gf-template-fallback");
    const template = await db.documentTemplate.create({ data: { workspaceId: staff.workspaceId, name: "Old draft", content: "<p>x</p>", placeholders: [], createdById: staff.userId, sharePointRelativeFolderPath: "Meetings" } });
    const doc = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title: "Old draft", pdf: await makePdfBytes(["old"]) });
    await db.generatedDocument.update({ where: { id: doc.id }, data: { templateId: template.id } });
    await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ routingReason: "TEMPLATE_ROUTE", intendedRelativePath: "Meetings" });
  });

  it("falls back to the default folder for a route with a blocked name", async () => {
    const { staff } = await setup("gf-blocked");
    await finalised(staff, "Blocked route", { route: "Deeds/CON" });
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ routingReason: "DESTINATION_PATH_INVALID", intendedRelativePath: "Generated documents/" + YEAR });
  });

  it("queues nothing for a document finalised only to be sent for signing, and the page shows nothing", async () => {
    const { staff } = await setup("gf-for-signing");
    const doc = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title: "Letter", pdf: await makePdfBytes(["letter"]) });
    await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id }, { queueSharePointFiling: false });
    expect(await rowsOf(staff.workspaceId)).toHaveLength(0);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).status).toBe("FINALIZED");
    expect(await getDocumentFiling(staff.ctx, doc.id)).toBeNull();
  });

  it("does not finalise, or queue, from a revision that was edited after it was read", async () => {
    const { staff } = await setup("gf-race");
    const doc = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title: "Edited meanwhile", pdf: await makePdfBytes(["a"]) });
    await db.generatedDocument.update({ where: { id: doc.id }, data: { revision: { increment: 1 } } });
    const filing = { workspaceId: staff.workspaceId, generatedDocumentId: doc.id, generatedRevision: 0, sourceStoredFileId: doc.pdfFileId, companyId: staff.company.id, connectorId: "x", destinationKind: "INTENDED" as const, documentTitleSnapshot: "t", routingReason: "NO_TEMPLATE_PATH" as const };
    await expect(lockFinalisedDocument(staff.ctx, { documentId: doc.id, revision: 0, userId: staff.userId, now: new Date(), title: "t", metadata: {}, vaultDocumentId: "v", pdf: new Uint8Array(), filing: filing as never })).rejects.toThrow(/changed by someone else/);
    expect(await rowsOf(staff.workspaceId)).toHaveLength(0);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).status).toBe("DRAFT");
  });
});

describe("what the document page says", () => {
  it("is about the current version only: nothing after a reopen, and nothing for an older filed revision", async () => {
    const { staff, system } = await setup("gf-page");
    const doc = await finalised(staff, "Filed once");
    await runSharePointFilings(system);
    expect(await getDocumentFiling(staff.ctx, doc.id)).toMatchObject({ state: "filed" });
    await unlockGeneratedDocument(staff.ctx, { documentId: doc.id, reason: "Edit" });
    expect(await getDocumentFiling(staff.ctx, doc.id)).toBeNull();
    await db.connector.updateMany({ where: { workspaceId: staff.workspaceId }, data: { configEncrypted: encryptText(JSON.stringify({ ...SHAREPOINT_VALUES, sharePointEnabled: false })) } });
    await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
    expect(await rowsOf(staff.workspaceId)).toHaveLength(1);
    expect(await getDocumentFiling(staff.ctx, doc.id)).toBeNull();
  });

  it("says closed, not filed, for a filing a person closed by hand", async () => {
    const { staff, system } = await setup("gf-closed");
    const doc = await finalised(staff, "Not needed");
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSize: 5 } });
    await runSharePointFilings(system);
    const [stuck] = await listSharePointFilings(staff.ctx);
    await resolveSharePointFiling(staff.ctx, { filingId: stuck!.id, note: "not needed" });
    expect(await getDocumentFiling(staff.ctx, doc.id)).toEqual({ state: "closed", webUrl: null });
  });
});

describe("reopening a document", () => {
  it("closes a stuck or given-up filing too, but leaves one that may already have uploaded, and the job and Retry never file it", async () => {
    const { staff, system, drive } = await setup("gf-stale");
    const review = await finalised(staff, "Stuck then reopened");
    const maybe = await finalised(staff, "Maybe uploaded");
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId, generatedDocumentId: review.id }, data: { status: "REVIEW_REQUIRED" } });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId, generatedDocumentId: maybe.id }, data: { status: "FAILED_RETRYABLE", targetFileName: "Maybe uploaded.pdf" } });
    await unlockGeneratedDocument(staff.ctx, { documentId: review.id, reason: "Edit" });
    await unlockGeneratedDocument(staff.ctx, { documentId: maybe.id, reason: "Edit" });
    const rows = await rowsOf(staff.workspaceId);
    const of = (id: string) => rows.find((row) => row.generatedDocumentId === id)!;
    expect(of(review.id)).toMatchObject({ status: "COMPLETED", filedAt: null });
    expect(of(review.id).resolvedAt).not.toBeNull();
    expect(of(maybe.id)).toMatchObject({ status: "FAILED_RETRYABLE", resolvedAt: null });

    await db.esigningSharePointFiling.updateMany({ where: { id: of(maybe.id).id }, data: { availableAt: new Date(0) } });
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    expect(drive.folderAt("Clients/" + COMPANY_FOLDER + "/Generated documents/" + YEAR)).toBeUndefined();
    expect(await db.esigningSharePointFiling.findUniqueOrThrow({ where: { id: of(maybe.id).id } })).toMatchObject({ status: "REVIEW_REQUIRED", claimToken: null });
    await expect(retrySharePointFiling(staff.ctx, { filingId: of(maybe.id).id })).rejects.toThrow(/reopened/);
  });

  it("closes a filing taken by a worker that died, once its lease has run out", async () => {
    const { staff } = await setup("gf-dead");
    const doc = await finalised(staff, "Dead worker");
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { status: "PROCESSING", claimToken: "dead", leaseExpiresAt: new Date(Date.now() - 60_000) } });
    await unlockGeneratedDocument(staff.ctx, { documentId: doc.id, reason: "Edit" });
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "COMPLETED", filedAt: null, claimToken: null });
  });

  it("drops a waiting filing when an agreement letter goes back to draft", async () => {
    const { staff } = await setup("gf-letter");
    const doc = await finalised(staff, "Engagement letter");
    expect(await getScopedDb(staff.ctx).$transaction((tx) => revertLetterToDraft(tx, staff.workspaceId, doc.id))).toBe(1);
    expect(await getScopedDb(staff.ctx).$transaction((tx) => revertLetterToDraft(tx, staff.workspaceId, doc.id))).toBeNull();
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "COMPLETED", filedAt: null });
  });

  it("records the dropped filing in the unlock audit entry", async () => {
    const { staff } = await setup("gf-audit");
    const doc = await finalised(staff, "Audited");
    await unlockGeneratedDocument(staff.ctx, { documentId: doc.id, reason: "Typo" });
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "DOCUMENT_UNLOCKED", resourceId: doc.id } });
    expect(entry.summary).toContain("waiting SharePoint filing was dropped");
  });

  it("closes a filing that has not started, and leaves a filed one", async () => {
    const { staff, system, drive } = await setup("gf-unlock");
    const waiting = await finalised(staff, "Not yet filed");
    await unlockGeneratedDocument(staff.ctx, { documentId: waiting.id, reason: "Typo" });
    const [closed] = await rowsOf(staff.workspaceId);
    expect(closed).toMatchObject({ status: "COMPLETED", resolutionNote: "The document was reopened before it was filed", filedAt: null });
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    expect(await listSharePointFilings(staff.ctx)).toHaveLength(0);
    expect(await getDocumentFiling(staff.ctx, waiting.id)).toBeNull();

    const done = await finalised(staff, "Already filed");
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    await unlockGeneratedDocument(staff.ctx, { documentId: done.id, reason: "Reopen" });
    const filedRow = (await rowsOf(staff.workspaceId)).find((row) => row.generatedDocumentId === done.id)!;
    expect(filedRow).toMatchObject({ status: "COMPLETED", resolvedAt: null });
    expect(drive.find(drive.folderAt("Clients/" + COMPANY_FOLDER + "/Generated documents/" + YEAR)!.id, "Already filed.pdf")).toBeDefined();
  });
});

describe("stale filings", () => {
  it("still files an archived document, and the page says filed after it is unarchived", async () => {
    const { staff, system } = await setup("gf-archived");
    const doc = await finalised(staff, "Archived before filing");
    await archiveGeneratedDocument(staff.ctx, { documentId: doc.id });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    await unarchiveGeneratedDocument(staff.ctx, { documentId: doc.id });
    expect(await getDocumentFiling(staff.ctx, doc.id)).toMatchObject({ state: "filed" });
  });

  it("closes a stale filing and carries on to the ones behind it in the same run, writing an audit entry", async () => {
    const { staff, system } = await setup("gf-behind");
    const stale = await finalised(staff, "Reopened, name saved");
    const plain = await finalised(staff, "Reopened, nothing saved");
    const good = await finalised(staff, "Still current");
    const where = (id: string) => ({ workspaceId: staff.workspaceId, generatedDocumentId: id });
    await db.esigningSharePointFiling.updateMany({ where: where(stale.id), data: { status: "FAILED_RETRYABLE", targetFileName: "x.pdf", availableAt: new Date(1000) } });
    await db.esigningSharePointFiling.updateMany({ where: where(plain.id), data: { availableAt: new Date(2000) } });
    await db.generatedDocument.updateMany({ where: { id: { in: [stale.id, plain.id] } }, data: { revision: { increment: 1 } } });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    const rows = await rowsOf(staff.workspaceId);
    const of = (id: string) => rows.find((row) => row.generatedDocumentId === id)!;
    expect(of(stale.id)).toMatchObject({ status: "REVIEW_REQUIRED", claimToken: null });
    expect(of(plain.id)).toMatchObject({ status: "COMPLETED", filedAt: null });
    expect(of(good.id).filedAt).not.toBeNull();
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_REVIEW", resourceId: stale.id } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_CLOSED", resourceId: plain.id } })).toBe(1);
  });

  it("Retry refuses a filing being worked on, and handles a stale one inside one transaction with an audit entry", async () => {
    const { staff } = await setup("gf-retry-stale");
    const busy = await finalised(staff, "Being uploaded");
    const named = await finalised(staff, "Stale, may be uploaded");
    const plain = await finalised(staff, "Stale, nothing uploaded");
    const where = (id: string) => ({ workspaceId: staff.workspaceId, generatedDocumentId: id });
    const idOf = async (id: string) => (await db.esigningSharePointFiling.findFirstOrThrow({ where: where(id) })).id;
    await db.esigningSharePointFiling.updateMany({ where: where(busy.id), data: { status: "PROCESSING", claimToken: "live", leaseExpiresAt: new Date(Date.now() + 600_000) } });
    await db.generatedDocument.update({ where: { id: busy.id }, data: { revision: { increment: 1 } } });
    await expect(retrySharePointFiling(staff.ctx, { filingId: await idOf(busy.id) })).rejects.toThrow(/being worked on/);
    expect(await db.esigningSharePointFiling.findFirstOrThrow({ where: where(busy.id) })).toMatchObject({ status: "PROCESSING", claimToken: "live" });

    await db.esigningSharePointFiling.updateMany({ where: where(named.id), data: { status: "REVIEW_REQUIRED", targetFileName: "x.pdf" } });
    await db.esigningSharePointFiling.updateMany({ where: where(plain.id), data: { status: "FAILED_PERMANENT" } });
    await db.generatedDocument.updateMany({ where: { id: { in: [named.id, plain.id] } }, data: { revision: { increment: 1 } } });
    await expect(retrySharePointFiling(staff.ctx, { filingId: await idOf(named.id) })).rejects.toThrow(/person to check/);
    await expect(retrySharePointFiling(staff.ctx, { filingId: await idOf(plain.id) })).rejects.toThrow(/not filed/);
    expect(await db.esigningSharePointFiling.findFirstOrThrow({ where: where(named.id) })).toMatchObject({ status: "REVIEW_REQUIRED" });
    expect(await db.esigningSharePointFiling.findFirstOrThrow({ where: where(plain.id) })).toMatchObject({ status: "COMPLETED", filedAt: null });
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: { in: ["ESIGNING_SHAREPOINT_FILING_REVIEW", "ESIGNING_SHAREPOINT_FILING_CLOSED"] } } })).toBe(2);
  });
});

describe("Retry after the company's folder was lost", () => {
  it("points the filing at the folder the company is linked to now, and forgets the old destination", async () => {
    const { staff, drive, system } = await setup("gf-relink");
    const doc = await finalised(staff, "Relinked");
    const where = { workspaceId: staff.workspaceId, generatedDocumentId: doc.id };
    await db.esigningSharePointFiling.updateMany({ where, data: { status: "REVIEW_REQUIRED", lastError: "The company's folder is no longer in SharePoint.", targetFileName: "old.pdf", resolvedDestinationId: "old-folder", resolvedDestinationDriveId: "old-drive" } });
    const before = await db.esigningSharePointFiling.findFirstOrThrow({ where });
    const fresh = drive.addFolder(drive.folderAt("Clients")!.id, "Kopi Lane Holdings (new folder)");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: fresh.id });
    await retrySharePointFiling(staff.ctx, { filingId: before.id });
    const after = await db.esigningSharePointFiling.findFirstOrThrow({ where });
    expect(after).toMatchObject({ status: "PENDING", intendedCompanyFolderId: fresh.id, targetFileName: null, resolvedDestinationId: null, resolvedDestinationDriveId: null });
    expect(after.intendedCompanyFolderId).not.toBe(before.intendedCompanyFolderId);
    // The audit entry of the Retry says the filing was pointed at another folder, and the next run files it there.
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_RETRIED" } });
    expect(entry.after).toMatchObject({ intendedCompanyFolderId: fresh.id });
    expect(entry.before).toMatchObject({ intendedCompanyFolderId: before.intendedCompanyFolderId });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.find(drive.folderAt("Clients/Kopi Lane Holdings (new folder)/Generated documents/" + YEAR)!.id, "Relinked.pdf")).toBeDefined();
  });
});

describe("the job", () => {
  it("files a large PDF through an upload session, and gives a taken name a suffix without touching the old file", async () => {
    const { staff, system, drive, companyFolder } = await setup("gf-large");
    const folder = drive.addFolder(drive.addFolder(companyFolder.id, "Generated documents").id, YEAR);
    drive.addFile(folder.id, "Annual report.pdf", await makePdfBytes(["somebody else's file"]));
    const big = new Uint8Array(6 * 1024 * 1024 + 123).fill(7);
    big.set(new TextEncoder().encode("%PDF-1.4\n"));
    await finalised(staff, "Annual report", { pdf: big });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.children(folder.id).map((item) => item.name).sort()).toEqual(["Annual report (2).pdf", "Annual report.pdf"]);
    expect(drive.find(folder.id, "Annual report (2).pdf")!.bytes.byteLength).toBe(big.byteLength);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "COMPLETED", targetFileName: "Annual report (2).pdf" });
  });

  it("sends a filing to review when the PDF's fingerprint no longer matches, and uploads nothing", async () => {
    const { staff, system, drive } = await setup("gf-changed");
    const doc = await finalised(staff, "Changed after finalising");
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId, generatedDocumentId: doc.id }, data: { sourceSignedHash: "0".repeat(64) } });
    await runSharePointFilings(system);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "REVIEW_REQUIRED", lastError: "The PDF changed since it was queued." });
    expect(drive.folderAt("Clients/" + COMPANY_FOLDER + "/Generated documents/" + YEAR)).toBeUndefined();
  });

  it("sends a filing to review when the PDF's size no longer matches", async () => {
    const { staff, system } = await setup("gf-size");
    await finalised(staff, "Size changed");
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSize: 5 } });
    await runSharePointFilings(system);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "REVIEW_REQUIRED", lastError: "The PDF changed since it was queued." });
  });

  it("sends a filing to review when the company's folder is gone, instead of Ad hoc signing", async () => {
    const { staff, system, drive, companyFolder } = await setup("gf-gone");
    await finalised(staff, "Folder deleted");
    drive.items.delete(companyFolder.id);
    await runSharePointFilings(system);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "REVIEW_REQUIRED", destinationKind: "INTENDED" });
  });
});

describe("the filing list", () => {
  it("lists a stuck generated filing with its document, and Retry and Mark as done work", async () => {
    const { staff, system, drive } = await setup("gf-list");
    const doc = await finalised(staff, "Stuck letter");
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSize: 5 } });
    await runSharePointFilings(system);
    const [listed] = await listSharePointFilings(staff.ctx);
    expect(listed).toMatchObject({ envelopeId: null, generatedDocumentId: doc.id, documentTitle: "Stuck letter", status: "REVIEW_REQUIRED" });

    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSize: (await db.storedFile.findFirstOrThrow({ where: { id: (await rowsOf(staff.workspaceId))[0]!.sourceStoredFileId! } })).sizeBytes } });
    await retrySharePointFiling(staff.ctx, { filingId: listed!.id });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.find(drive.folderAt("Clients/" + COMPANY_FOLDER + "/Generated documents/" + YEAR)!.id, "Stuck letter.pdf")).toBeDefined();
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_RETRIED", resource: "generation", resourceId: doc.id } })).toBe(1);

    const second = await finalised(staff, "Closed by hand");
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId, generatedDocumentId: second.id }, data: { sourceSize: 5 } });
    await runSharePointFilings(system);
    const [stuck] = await listSharePointFilings(staff.ctx);
    await resolveSharePointFiling(staff.ctx, { filingId: stuck!.id, note: "Filed by hand" });
    expect(await listSharePointFilings(staff.ctx)).toHaveLength(0);
    expect(await getDocumentFiling(staff.ctx, second.id)).toMatchObject({ state: "closed" });
  });

  it("records a failure of a generated filing against the document's audit trail", async () => {
    const { staff, system } = await setup("gf-fail");
    const doc = await finalised(staff, "Fails");
    const [row] = await claimFilingRows(system);
    await recordFilingFailure(system, { ...row!, attempts: 6 }, new Error("boom"));
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_FAILED", resource: "generation", resourceId: doc.id } })).toBe(1);
  });
});

describe("the one-source rule", () => {
  it("refuses a row with both sources or with neither", async () => {
    const { staff } = await setup("gf-check");
    const doc = await finalised(staff, "Source rule");
    const [row] = await rowsOf(staff.workspaceId);
    const base = { ...row!, id: undefined, createdAt: undefined, updatedAt: undefined, generatedRevision: undefined };
    const envelope = await db.esigningEnvelope.create({ data: { workspaceId: staff.workspaceId, createdById: staff.userId, title: "E", certificateId: randomUUID() } });
    const envelopeDocument = await db.esigningEnvelopeDocument.create({ data: { workspaceId: staff.workspaceId, envelopeId: envelope.id, sourceKind: "UPLOAD", storedFileId: row!.sourceStoredFileId, fileName: "E.pdf", originalHash: "h", pageCount: 1, sortOrder: 0, fileSize: 1 } });
    await expect(db.esigningSharePointFiling.create({ data: { ...base, generatedRevision: 9, envelopeId: envelope.id, envelopeDocumentId: envelopeDocument.id } })).rejects.toThrow(/one_source_check/);
    await expect(db.esigningSharePointFiling.create({ data: { ...base, generatedRevision: 9, generatedDocumentId: null } })).rejects.toThrow(/one_source_check/);
    // The revision and the stored PDF are part of the rule too: a row without either is refused.
    await expect(db.esigningSharePointFiling.create({ data: { ...base, generatedRevision: null } })).rejects.toThrow(/one_source_check/);
    await expect(db.esigningSharePointFiling.create({ data: { ...base, generatedRevision: 9, sourceStoredFileId: null } })).rejects.toThrow(/one_source_check/);
    expect(doc.id).toBe(row!.generatedDocumentId);
  });
});
