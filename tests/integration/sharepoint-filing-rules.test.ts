import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { listSharePointFilings } from "@/server/sharepoint/filing/list-sharepoint-filings";
import { claimFilingRows } from "@/server/sharepoint/filing/claim-filing-rows";
import { processClaimedFiling } from "@/server/sharepoint/filing/process-claimed-filing";
import { readStoredFile } from "@/lib/storage/read-file";
import { retrySharePointFiling } from "@/server/sharepoint/filing/retry-sharepoint-filing";
import { runSharePointFilings } from "@/server/sharepoint/filing/run-sharepoint-filings";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { loadPickerRoot } from "@/server/sharepoint/picker/load-picker-root";
import { FAKE_APP_ID } from "../helpers/fake-drive/fake-app-id";
import { fakeDrivePost, UPLOAD_HOST } from "../helpers/fake-drive/fake-drive-post";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { completeEnvelope } from "./helpers/complete-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: Parameters<typeof makeVaultUser>[1] = [["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"], ["companies", "READ"], ["companies", "UPDATE"]];
const YEAR = String(singaporeParts(new Date()).year);
const FILED = "Share transfer (signed).pdf";
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});
afterEach(() => {
  expectAllScripted();
  clearTokenCache();
  vi.unstubAllGlobals();
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, connector: Parameters<typeof makeSharePointConnector>[1] | null = {}) {
  const staff = await makeVaultUser(label, GRANTS);
  workspaces.push(staff.workspaceId);
  if (connector) await makeSharePointConnector(staff.workspaceId, connector);
  return { staff, system: makeSystemCtx(staff.workspaceId, "SharePoint filing test", []) };
}
const rowsOf = (workspaceId: string) => db.esigningSharePointFiling.findMany({ where: { workspaceId }, orderBy: { createdAt: "asc" } });
const rowOf = async (workspaceId: string) => (await rowsOf(workspaceId))[0]!;
const adHocYear = (drive: ReturnType<typeof installFakeDrive>["drive"]) => drive.folderAt("Ad hoc signing/" + YEAR)!;

// Runs `before` once, just before the first call to an upload address, then lets the call through.
function beforeFirstUpload(before: () => Promise<void>): void {
  const inner = globalThis.fetch;
  let done = false;
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    if (!done && String(input instanceof Request ? input.url : input).startsWith(UPLOAD_HOST)) {
      done = true;
      await before();
    }
    return inner(input, init);
  });
}

describe("SharePoint is off until an admin switches it on", () => {
  it("queues nothing for a connector that has a site but no switch, and the picker refuses; the same connector switched on works", async () => {
    const { staff, system } = await setup("spr-off", { sharePointEnabled: false });
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    expect(await rowsOf(staff.workspaceId)).toHaveLength(0);
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    await expect(loadPickerRoot(staff.ctx, null)).rejects.toThrow(/not switched on/);

    await db.connector.deleteMany({ where: { workspaceId: staff.workspaceId } });
    await makeSharePointConnector(staff.workspaceId);
    await completeEnvelope(staff, { withCompany: false });
    expect(await rowsOf(staff.workspaceId)).toHaveLength(1);
  });

  it("leaves queued filings waiting, not in review, while the connector is switched off, and files them when it is back", async () => {
    const { staff, system } = await setup("spr-paused");
    const { drive } = installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await db.connector.updateMany({ where: { workspaceId: staff.workspaceId }, data: { status: "DISABLED" } });
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "PENDING", attempts: 0, lastError: null });
    await db.connector.updateMany({ where: { workspaceId: staff.workspaceId }, data: { status: "ENABLED" } });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.find(adHocYear(drive).id, FILED)).toBeDefined();
  });

  it("lists a freshly queued filing as waiting", async () => {
    const { staff } = await setup("spr-listed");
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    expect(await listSharePointFilings(staff.ctx)).toMatchObject([{ status: "PENDING", error: null }]);
  });

  it("stops filing the rest of a batch when SharePoint is switched off during the run: they stay waiting, with no try counted", async () => {
    const { staff, system } = await setup("spr-off-mid");
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await completeEnvelope(staff, { withCompany: false });
    // Switched off after the first claim, before the filing is worked on.
    const [claimed] = await claimFilingRows(system, new Date(), 1);
    await db.connector.updateMany({ where: { workspaceId: staff.workspaceId }, data: { status: "DISABLED" } });
    expect(await processClaimedFiling(system, claimed!)).toBe("failed");
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    for (const row of await rowsOf(staff.workspaceId)) expect(row).toMatchObject({ status: "PENDING", attempts: 0, lastError: null, claimToken: null });
  });

  it("keeps Retry from hitting the file-name index when the connector was replaced and another filing holds the same folder and name", async () => {
    const { staff } = await setup("spr-retry-name");
    const { drive } = installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await completeEnvelope(staff, { withCompany: false });
    await db.connector.updateMany({ where: { workspaceId: staff.workspaceId }, data: { isDefault: false } });
    const fresh = await makeSharePointConnector(staff.workspaceId);
    const [first, second] = await rowsOf(staff.workspaceId);
    // The second filing was filed under the new connector, holding the name the first one had been given under the old one.
    await db.esigningSharePointFiling.update({ where: { id: first!.id }, data: { status: "REVIEW_REQUIRED", resolvedDestinationDriveId: drive.driveId, resolvedDestinationId: "folder-1", targetFileName: FILED } });
    await db.esigningSharePointFiling.update({ where: { id: second!.id }, data: { connectorId: fresh.id, resolvedDestinationDriveId: drive.driveId, resolvedDestinationId: "folder-1", targetFileName: FILED } });
    await retrySharePointFiling(staff.ctx, { filingId: first!.id });
    expect(await db.esigningSharePointFiling.findUniqueOrThrow({ where: { id: first!.id } })).toMatchObject({ status: "PENDING", connectorId: fresh.id, targetFileName: null, resolvedDestinationId: null });
  });

  it("sends a filing of a replaced connector to review, and Retry points it at the connector now in use", async () => {
    const { staff, system } = await setup("spr-replaced");
    const { drive } = installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await db.connector.updateMany({ where: { workspaceId: staff.workspaceId }, data: { isDefault: false } });
    const fresh = await makeSharePointConnector(staff.workspaceId);
    await runSharePointFilings(system);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "REVIEW_REQUIRED", lastErrorCode: "needs_review" });
    await retrySharePointFiling(staff.ctx, { filingId: (await rowOf(staff.workspaceId)).id });
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "PENDING", connectorId: fresh.id });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.find(adHocYear(drive).id, FILED)).toBeDefined();
  });
});

describe("a file that is not this filing's own is never taken for it", () => {
  it("files under the next name when the same app made a file of the same name and size with other bytes", async () => {
    const { staff, system } = await setup("spr-samesize");
    const { drive } = installFakeDrive();
    const { envelopeId, documentId } = await completeEnvelope(staff, { withCompany: false });
    const artifact = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, documentId, kind: "SIGNED_DOCUMENT" } });
    const folder = drive.addFolder(drive.addFolder(drive.rootId, "Ad hoc signing").id, YEAR);
    const other = drive.addFile(folder.id, FILED, new Uint8Array(artifact.byteSize).fill(1), FAKE_APP_ID);
    await runSharePointFilings(system);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "COMPLETED", uploadedFileName: "Share transfer (signed) (2).pdf" });
    expect((await rowOf(staff.workspaceId)).uploadedItemId).not.toBe(other.id);
    expect(drive.find(folder.id, FILED)!.bytes[0]).toBe(1);
  });

  it("does not take even an identical file for its own when this filing never wrote it", async () => {
    const { staff, system } = await setup("spr-identical");
    const { drive } = installFakeDrive();
    const { envelopeId, documentId } = await completeEnvelope(staff, { withCompany: false });
    const artifact = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, documentId, kind: "SIGNED_DOCUMENT" } });
    const { bytes } = await readStoredFile(system, artifact.storedFileId);
    const folder = drive.addFolder(drive.addFolder(drive.rootId, "Ad hoc signing").id, YEAR);
    const other = drive.addFile(folder.id, FILED, new Uint8Array(bytes), FAKE_APP_ID);
    await runSharePointFilings(system);
    const done = await rowOf(staff.workspaceId);
    expect(done).toMatchObject({ status: "COMPLETED", uploadedFileName: "Share transfer (signed) (2).pdf" });
    expect(done.uploadedItemId).not.toBe(other.id);
  });

  it("keeps two workspaces on the same site apart: each gets its own file, and neither row points at the other's", async () => {
    const first = await setup("spr-ws-a");
    const second = await setup("spr-ws-b");
    const { drive } = installFakeDrive();
    await completeEnvelope(first.staff, { withCompany: false });
    await completeEnvelope(second.staff, { withCompany: false });
    expect(await runSharePointFilings(first.system)).toEqual({ filed: 1, failed: 0 });
    expect(await runSharePointFilings(second.system)).toEqual({ filed: 1, failed: 0 });
    const [a, b] = [await rowOf(first.staff.workspaceId), await rowOf(second.staff.workspaceId)];
    expect(a.uploadedItemId).not.toBe(b.uploadedItemId);
    expect(new Set([a.uploadedItemId, b.uploadedItemId]).size).toBe(2);
    expect([a.uploadedFileName, b.uploadedFileName].sort()).toEqual(["Share transfer (signed) (2).pdf", FILED]);
    expect(drive.children(adHocYear(drive).id)).toHaveLength(2);
  });

  it("files each of three copies once when two job runs go at the same time", async () => {
    const { staff, system } = await setup("spr-twice");
    const { drive } = installFakeDrive();
    for (let i = 0; i < 3; i++) await completeEnvelope(staff, { withCompany: false });
    const [one, two] = await Promise.all([runSharePointFilings(system), runSharePointFilings(system)]);
    expect(one.filed + two.filed).toBe(3);
    expect((await rowsOf(staff.workspaceId)).map((row) => row.status)).toEqual(["COMPLETED", "COMPLETED", "COMPLETED"]);
    expect(drive.children(adHocYear(drive).id).map((item) => item.name).sort()).toEqual(["Share transfer (signed) (2).pdf", "Share transfer (signed) (3).pdf", FILED]);
  });
});

describe("claims and leases", () => {
  it("takes one filing at a time: while one uploads the others still wait with no try counted", async () => {
    const { staff, system } = await setup("spr-onebyone");
    installFakeDrive();
    for (let i = 0; i < 3; i++) await completeEnvelope(staff, { withCompany: false });
    const seen: string[][] = [];
    beforeFirstUpload(async () => void seen.push((await rowsOf(staff.workspaceId)).map((row) => row.status + ":" + row.attempts)));
    await runSharePointFilings(system);
    expect(seen[0]!.slice().sort()).toEqual(["PENDING:0", "PENDING:0", "PROCESSING:1"]);
  });

  it("renews its lease before sending, so a long upload does not run past it", async () => {
    const { staff, system } = await setup("spr-renew");
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    const [claimed] = await claimFilingRows(system, new Date(), 1);
    await db.esigningSharePointFiling.update({ where: { id: claimed!.id }, data: { leaseExpiresAt: new Date(Date.now() + 5_000) } });
    let leaseAtUpload = 0;
    beforeFirstUpload(async () => void (leaseAtUpload = (await rowOf(staff.workspaceId)).leaseExpiresAt!.getTime()));
    expect(await processClaimedFiling(system, claimed!)).toBe("filed");
    expect(leaseAtUpload).toBeGreaterThan(Date.now() + 10 * 60 * 1000);
  });

  it("ignores the success of a worker that lost its lease during the upload, and the next worker takes the file as its own", async () => {
    const { staff, system } = await setup("spr-latesuccess");
    const { drive } = installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    const [claimed] = await claimFilingRows(system, new Date(), 1);
    beforeFirstUpload(async () => void (await db.esigningSharePointFiling.update({ where: { id: claimed!.id }, data: { claimToken: "another-worker-0000000000000000000", leaseExpiresAt: new Date(Date.now() - 1000) } })));
    expect(await processClaimedFiling(system, claimed!)).toBe("failed");
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "PROCESSING", claimToken: "another-worker-0000000000000000000", uploadedItemId: null });
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILED" } })).toBe(0);
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.children(adHocYear(drive).id)).toHaveLength(1);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "COMPLETED", uploadedFileName: FILED });
  });
});

describe("a stale name after a reroute", () => {
  it("does not make the retry fail when the company folder was deleted between two tries and the name is held in Ad hoc signing", async () => {
    const { staff, system } = await setup("spr-stale");
    const { drive } = installFakeDrive();
    const company = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "Kopi Lane Holdings Pte. Ltd");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: company.id });
    await completeEnvelope(staff, { withCompany: false });
    await runSharePointFilings(system);
    const held = await rowOf(staff.workspaceId);
    await completeEnvelope(staff, { withCompany: true });
    const second = (await rowsOf(staff.workspaceId)).find((row) => row.id !== held.id)!;
    // Try 1 reserved the name in the company's Signed documents folder and failed; then the company folder was deleted.
    await db.esigningSharePointFiling.update({ where: { id: second.id }, data: { resolvedDestinationDriveId: "drive-1", resolvedDestinationId: "gone-folder", targetFileName: FILED, attempts: 1, status: "FAILED_RETRYABLE", availableAt: new Date(0) } });
    drive.items.delete(company.id);
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(await db.esigningSharePointFiling.findUniqueOrThrow({ where: { id: second.id } })).toMatchObject({ status: "COMPLETED", destinationKind: "ORPHAN", routingReason: "COMPANY_FOLDER_UNAVAILABLE", uploadedFileName: "Share transfer (signed) (2).pdf" });
  });
});

describe("problems waiting never fixes go to a person at once", () => {
  it("sends a file where a folder is needed to review on the first try, in plain words", async () => {
    const { staff, system } = await setup("spr-filefolder");
    const { drive } = installFakeDrive();
    drive.addFile(drive.rootId, "Ad hoc signing", new Uint8Array([1]));
    await completeEnvelope(staff, { withCompany: false });
    await runSharePointFilings(system);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "REVIEW_REQUIRED", attempts: 1, lastErrorCode: "needs_review", lastError: "There is a file named Ad hoc signing where a folder is needed." });
  });

  it("sends a filing to review when every name up to (50) is taken", async () => {
    const { staff, system } = await setup("spr-nofree");
    const { drive } = installFakeDrive();
    const folder = drive.addFolder(drive.addFolder(drive.rootId, "Ad hoc signing").id, YEAR);
    drive.addFile(folder.id, FILED, new Uint8Array([1]));
    for (let n = 2; n <= 50; n++) drive.addFile(folder.id, "Share transfer (signed) (" + n + ").pdf", new Uint8Array([n]));
    await completeEnvelope(staff, { withCompany: false });
    await runSharePointFilings(system);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "REVIEW_REQUIRED", attempts: 1, lastError: expect.stringContaining("No free file name") });
  });
});

describe("the library and the path", () => {
  it("checks a set Library ID against the site's list of libraries, and refuses one that is not the site's", async () => {
    const good = await setup("spr-lib-good", { driveId: "drive-1" });
    const { fake } = installFakeDrive();
    await completeEnvelope(good.staff, { withCompany: false });
    expect(await runSharePointFilings(good.system)).toEqual({ filed: 1, failed: 0 });
    expect(fake.calls("GET", "/sites/:site/drives")).toHaveLength(1);

    const bad = await setup("spr-lib-bad", { driveId: "another-sites-library" });
    await completeEnvelope(bad.staff, { withCompany: false });
    await runSharePointFilings(bad.system);
    expect(await rowOf(bad.staff.workspaceId)).toMatchObject({ status: "FAILED_RETRYABLE", lastErrorCode: "graph_404" });
    expect(fake.calls("POST", "/drives/another-sites-library/items/*")).toHaveLength(0);
  });

  it("sends an ad hoc filing queued for another library to review instead of filing it into the library now set up", async () => {
    const { staff, system } = await setup("spr-lib-moved");
    const { drive } = installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { orphanDriveId: "the-old-library" } });
    await runSharePointFilings(system);
    expect(await rowOf(staff.workspaceId)).toMatchObject({ status: "REVIEW_REQUIRED", lastError: expect.stringContaining("not the one this filing was queued for") });
    expect(drive.folderAt("Ad hoc signing")).toBeUndefined();
    // Retry points the filing at the library now set up, so it is filed this time.
    await retrySharePointFiling(staff.ctx, { filingId: (await rowOf(staff.workspaceId)).id });
    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    expect(drive.find(adHocYear(drive).id, FILED)).toBeDefined();
  });

  it("keeps the whole path under 400 characters by shortening the file name", async () => {
    const { staff, system } = await setup("spr-longpath");
    const { drive } = installFakeDrive();
    const company = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "K".repeat(250));
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: company.id });
    await completeEnvelope(staff, { withCompany: true, fileName: "T".repeat(190) + ".pdf" });
    await runSharePointFilings(system);
    const done = await rowOf(staff.workspaceId);
    expect(done.status).toBe("COMPLETED");
    const path = drive.pathOf(drive.items.get(done.uploadedItemId!)!);
    expect(path.length).toBeLessThanOrEqual(400);
    expect(done.uploadedFileName!.length).toBeLessThan(190);
    expect(done.uploadedFileName!.endsWith(" (signed).pdf")).toBe(true);
  });

  it("still keeps the path limit when Graph's answer for a folder it just made has no path (the folder is read again)", async () => {
    const { staff, system } = await setup("spr-nopath");
    const { drive, fake } = installFakeDrive();
    fake.on("POST", "/drives/drive-1/items/*", (request) => {
      const reply = fakeDrivePost(drive, request);
      return reply.json && !request.path.endsWith("/createUploadSession") ? { ...reply, json: { ...(reply.json as object), parentReference: undefined } } : reply;
    });
    const company = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "K".repeat(250));
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: company.id });
    await completeEnvelope(staff, { withCompany: true, fileName: "T".repeat(190) + ".pdf" });
    await runSharePointFilings(system);
    const done = await rowOf(staff.workspaceId);
    expect(done.status).toBe("COMPLETED");
    expect(drive.pathOf(drive.items.get(done.uploadedItemId!)!).length).toBeLessThanOrEqual(400);
  });
});
