import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { claimFilingRows } from "@/server/sharepoint/filing/claim-filing-rows";
import { countUnlistedSharePointFilings } from "@/server/sharepoint/filing/count-unlisted-sharepoint-filings";
import { listEnvelopeFilings } from "@/server/sharepoint/filing/list-envelope-filings";
import { listSharePointFilings } from "@/server/sharepoint/filing/list-sharepoint-filings";
import { resolveSharePointFiling } from "@/server/sharepoint/filing/resolve-sharepoint-filing";
import { retrySharePointFiling } from "@/server/sharepoint/filing/retry-sharepoint-filing";
import { runSharePointFilings } from "@/server/sharepoint/filing/run-sharepoint-filings";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { completeEnvelope } from "./helpers/complete-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeDraftDocument } from "./helpers/make-draft-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector, SHAREPOINT_VALUES } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

// Lets one test run a change on the filing between Retry's read of it and its guarded update, as a second person would.
const between = vi.hoisted(() => ({ run: null as null | (() => Promise<void>) }));
vi.mock("@/server/sharepoint/filing/relink-filing-folder", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/sharepoint/filing/relink-filing-folder")>();
  return {
    relinkFilingFolder: async (...args: Parameters<typeof real.relinkFilingFolder>) => {
      await between.run?.();
      return real.relinkFilingFolder(...args);
    },
  };
});

const GRANTS: [string, PermissionAction][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"], ["companies", "READ"], ["companies", "UPDATE"],
  ["generation", "READ"], ["generation", "UPDATE"], ["generation", "CREATE"], ["templates", "READ"], ["vault", "CREATE"], ["vault", "READ"],
];
const YEAR = String(singaporeParts(new Date()).year);
const FILED = "Share transfer (signed).pdf";
const OLD_LIBRARY = "the-old-library";
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});
afterEach(() => {
  between.run = null;
  expectAllScripted();
  clearTokenCache();
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
}, 120_000);

// A workspace with SharePoint on, a fake library, and the company linked to a folder in it.
async function setup(label: string) {
  const staff = await makeVaultUser(label, GRANTS);
  workspaces.push(staff.workspaceId);
  await makeSharePointConnector(staff.workspaceId, { driveId: "drive-1" });
  const { drive } = installFakeDrive();
  const clients = drive.addFolder(drive.rootId, "Clients");
  const companyFolder = drive.addFolder(clients.id, "Kopi Lane Holdings Pte. Ltd");
  await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: companyFolder.id });
  return { staff, drive, clients, companyFolder, system: makeSystemCtx(staff.workspaceId, "Filing review fixes test", []) };
}
const rowsOf = (workspaceId: string) => db.esigningSharePointFiling.findMany({ where: { workspaceId }, orderBy: { createdAt: "asc" } });
const rowOf = async (workspaceId: string) => (await rowsOf(workspaceId))[0]!;
const moveLinkToOldLibrary = (workspaceId: string) => db.companySharePointFolder.updateMany({ where: { workspaceId }, data: { driveId: OLD_LIBRARY } });

describe("a company linked in another library", () => {
  it("is not used when a copy is queued: the copy goes to Ad hoc signing and is filed", async () => {
    const { staff, drive, system } = await setup("rv-plan-lib");
    await moveLinkToOldLibrary(staff.workspaceId);
    await completeEnvelope(staff, { withCompany: true });
    expect(await rowOf(staff.workspaceId)).toMatchObject({ destinationKind: "ORPHAN", routingReason: "NO_COMPANY_MAPPING", intendedCompanyFolderId: null });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.find(drive.folderAt("Ad hoc signing/" + YEAR)!.id, FILED)).toBeDefined();
  });

  it("sends a copy queued with such a link to Ad hoc signing instead of review, saying why", async () => {
    const { staff, drive, system } = await setup("rv-dest-lib");
    await completeEnvelope(staff, { withCompany: true });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { intendedCompanyDriveId: OLD_LIBRARY } });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "COMPLETED", destinationKind: "ORPHAN", routingReason: "COMPANY_FOLDER_UNAVAILABLE" });
    expect(drive.find(drive.folderAt("Ad hoc signing/" + YEAR)!.id, FILED)).toBeDefined();
  });

  it("Retry of a copy stuck after the library changed files it in Ad hoc signing when the company has no link in the library now set up", async () => {
    const { staff, drive, system } = await setup("rv-retry-adhoc");
    await completeEnvelope(staff, { withCompany: true });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { orphanDriveId: OLD_LIBRARY, intendedCompanyDriveId: OLD_LIBRARY } });
    await moveLinkToOldLibrary(staff.workspaceId);
    await runSharePointFilings(system);
    const stuck = await rowOf(staff.workspaceId);
    expect(stuck.status).toBe("REVIEW_REQUIRED");
    await retrySharePointFiling(staff.ctx, { filingId: stuck.id });
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "PENDING", destinationKind: "ORPHAN", intendedCompanyFolderId: null, intendedRelativePath: "Ad hoc signing/" + YEAR });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.find(drive.folderAt("Ad hoc signing/" + YEAR)!.id, FILED)).toBeDefined();
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_RETRIED" } });
    expect(entry.before).toMatchObject({ destinationKind: "INTENDED", intendedCompanyDriveId: OLD_LIBRARY });
    expect(entry.after).toMatchObject({ destinationKind: "ORPHAN", intendedCompanyFolderId: null });
    expect(entry.summary).toContain("Ad hoc signing");
    expect(entry.summary).not.toContain("pointed at the company's folder link");
  });

  it("Retry with SharePoint switched off leaves where a copy goes alone", async () => {
    const { staff } = await setup("rv-retry-off");
    await completeEnvelope(staff, { withCompany: true });
    const before = await rowOf(staff.workspaceId);
    // The company is now linked under another connection, and SharePoint is switched off: there is nothing to look the link up in.
    const other = await db.connector.create({ data: { workspaceId: staff.workspaceId, type: "SHAREPOINT", name: "Other", provider: "microsoft-graph", isDefault: false, status: "ENABLED", configEncrypted: encryptText(JSON.stringify(SHAREPOINT_VALUES)) } });
    await db.companySharePointFolder.updateMany({ where: { workspaceId: staff.workspaceId }, data: { connectorId: other.id } });
    await db.connector.updateMany({ where: { workspaceId: staff.workspaceId }, data: { configEncrypted: encryptText(JSON.stringify({ ...SHAREPOINT_VALUES, driveId: "drive-1", sharePointEnabled: false })) } });
    await db.esigningSharePointFiling.update({ where: { id: before.id }, data: { status: "REVIEW_REQUIRED", lastError: "Look at this." } });
    await retrySharePointFiling(staff.ctx, { filingId: before.id });
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "PENDING", destinationKind: "INTENDED", intendedCompanyFolderId: before.intendedCompanyFolderId, intendedRelativePath: before.intendedRelativePath });
  });

  it("Retry says in its audit entry when it moves a copy to another library", async () => {
    const { staff } = await setup("rv-retry-library");
    await completeEnvelope(staff, { withCompany: false });
    const queued = await rowOf(staff.workspaceId);
    await db.esigningSharePointFiling.update({ where: { id: queued.id }, data: { status: "REVIEW_REQUIRED", orphanDriveId: OLD_LIBRARY, lastError: "Look at this." } });
    await retrySharePointFiling(staff.ctx, { filingId: queued.id });
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_RETRIED" } });
    expect(entry.before).toMatchObject({ libraryId: OLD_LIBRARY });
    expect(entry.after).toMatchObject({ libraryId: "drive-1" });
    expect(entry.summary).toContain("library now set up");
  });

  it("Retry files the copy in the folder the company is linked to in the library now set up, and the audit entry says so", async () => {
    const { staff, drive, clients, system } = await setup("rv-retry-relink");
    await completeEnvelope(staff, { withCompany: true });
    const before = await rowOf(staff.workspaceId);
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { orphanDriveId: OLD_LIBRARY, intendedCompanyDriveId: OLD_LIBRARY } });
    await runSharePointFilings(system);
    const fresh = drive.addFolder(clients.id, "Kopi Lane Holdings (new library)");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: fresh.id });
    await retrySharePointFiling(staff.ctx, { filingId: before.id });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "COMPLETED", destinationKind: "INTENDED", intendedCompanyFolderId: fresh.id });
    expect(drive.find(drive.folderAt("Clients/Kopi Lane Holdings (new library)/Signed documents/" + YEAR)!.id, FILED)).toBeDefined();
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_RETRIED" } });
    expect(entry.after).toMatchObject({ intendedCompanyFolderId: fresh.id });
    expect(entry.before).toMatchObject({ intendedCompanyFolderId: before.intendedCompanyFolderId });
  });
});

describe("Retry and a filing a person already closed", () => {
  it("refuses it and keeps the note", async () => {
    const { staff, system } = await setup("rv-resolved");
    await completeEnvelope(staff, { withCompany: false });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSignedHash: "0".repeat(64) } });
    await runSharePointFilings(system);
    const stuck = await rowOf(staff.workspaceId);
    await resolveSharePointFiling(staff.ctx, { filingId: stuck.id, note: "Filed by hand" });
    await expect(retrySharePointFiling(staff.ctx, { filingId: stuck.id })).rejects.toThrow(/marked as done/);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "REVIEW_REQUIRED", resolutionNote: "Filed by hand", resolvedById: staff.userId });
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_RETRIED" } })).toBe(0);
  });
});

describe("Retry and a person closing the filing at the same moment", () => {
  it("is refused by the guarded update, and the note is kept", async () => {
    const { staff } = await setup("rv-resolved-race");
    await completeEnvelope(staff, { withCompany: false });
    const queued = await rowOf(staff.workspaceId);
    await db.esigningSharePointFiling.update({ where: { id: queued.id }, data: { status: "REVIEW_REQUIRED", lastError: "Look at this." } });
    between.run = async () => {
      await db.esigningSharePointFiling.update({ where: { id: queued.id }, data: { resolvedAt: new Date(), resolutionNote: "Filed by hand" } });
    };
    await expect(retrySharePointFiling(staff.ctx, { filingId: queued.id })).rejects.toThrow(/marked as done/);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "REVIEW_REQUIRED", resolutionNote: "Filed by hand" });
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_RETRIED" } })).toBe(0);
  });
});

describe("a filing whose worker keeps dying", () => {
  it("goes to a person once every try is used, instead of being taken over for ever", async () => {
    const { staff, system } = await setup("rv-worn-out");
    await completeEnvelope(staff, { withCompany: false });
    const [taken] = await claimFilingRows(system);
    await db.esigningSharePointFiling.update({ where: { id: taken!.id }, data: { attempts: 6, leaseExpiresAt: new Date(Date.now() - 1000) } });
    expect(await claimFilingRows(system)).toHaveLength(0);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "REVIEW_REQUIRED", claimToken: null, leaseExpiresAt: null, attempts: 6 });
    expect((await rowOf(staff.workspaceId)).lastError).toMatch(/Retry/);
    const audit = { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_REVIEW" };
    expect(await db.auditLog.count({ where: audit })).toBe(1);
    expect(await claimFilingRows(system)).toHaveLength(0);
    expect(await db.auditLog.count({ where: audit })).toBe(1);
    expect(await listSharePointFilings(staff.ctx)).toMatchObject([{ status: "REVIEW_REQUIRED" }]);
  });
});

describe("the filing list", () => {
  it("shows what needs a person before what is waiting, and counts what it leaves out", async () => {
    const { staff } = await setup("rv-list-order");
    const doc = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title: "Listed letter", pdf: await makePdfBytes(["Listed letter"]) });
    await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
    const base = await rowOf(staff.workspaceId);
    const { id: _id, createdAt: _c, updatedAt: _u, ...copy } = base;
    const clone = (revision: number, status: "PENDING" | "REVIEW_REQUIRED") => ({ ...copy, generatedRevision: revision, status });
    await db.esigningSharePointFiling.createMany({ data: Array.from({ length: 50 }, (_, index) => clone(100 + index, "PENDING")) });
    await db.esigningSharePointFiling.create({ data: clone(999, "REVIEW_REQUIRED") });
    const listed = await listSharePointFilings(staff.ctx);
    expect(listed).toHaveLength(50);
    expect(listed[0]).toMatchObject({ status: "REVIEW_REQUIRED" });
    expect(await countUnlistedSharePointFilings(staff.ctx)).toBe(2);
  });
});

describe("filings brought over from Oakcloud that are already filed", () => {
  it("are never taken, listed or retried, and their names stay taken", async () => {
    const { staff, drive, system } = await setup("rv-migrated-done");
    await completeEnvelope(staff, { withCompany: true });
    await runSharePointFilings(system);
    const done = await rowOf(staff.workspaceId);
    expect(done.status).toBe("COMPLETED");
    drive.items.delete(done.uploadedItemId!);
    await db.esigningSharePointFiling.update({ where: { id: done.id }, data: { claimToken: null, claimedAt: null, leaseExpiresAt: null, uploadedItemId: null } });

    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    expect(await claimFilingRows(system)).toHaveLength(0);
    expect(await listSharePointFilings(staff.ctx)).toHaveLength(0);
    await expect(retrySharePointFiling(staff.ctx, { filingId: done.id })).rejects.toThrow(/already filed/);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "COMPLETED", targetFileName: done.targetFileName });

    await completeEnvelope(staff, { withCompany: true });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    const next = (await rowsOf(staff.workspaceId))[1]!;
    expect(next.uploadedFileName).toBe("Share transfer (signed) (2).pdf");
  });
});

describe("the envelope page's filing list", () => {
  it("tells a filing closed by hand from a filed one and names the linked folder", async () => {
    const { staff, system } = await setup("rv-envelope-filings");
    const { envelopeId } = await completeEnvelope(staff, { withCompany: true });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSignedHash: "0".repeat(64) } });
    await runSharePointFilings(system);
    const open = await rowOf(staff.workspaceId);
    expect(await listEnvelopeFilings(staff.ctx, envelopeId)).toMatchObject([{ id: open.id, documentId: open.envelopeDocumentId, webUrl: null, canRetry: true, canClose: true }]);
    await resolveSharePointFiling(staff.ctx, { filingId: open.id, note: "Not filed after all" });
    expect(await listEnvelopeFilings(staff.ctx, envelopeId)).toMatchObject([
      { status: "REVIEW_REQUIRED", closedByHand: true, folderName: "Kopi Lane Holdings Pte. Ltd", canRetry: false, canClose: false },
    ]);
  });
});
