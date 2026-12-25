import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { PermissionError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { claimFilingRows } from "@/server/sharepoint/filing/claim-filing-rows";
import { listSharePointFilings } from "@/server/sharepoint/filing/list-sharepoint-filings";
import { recordFilingFailure } from "@/server/sharepoint/filing/record-filing-failure";
import { resolveSharePointFiling } from "@/server/sharepoint/filing/resolve-sharepoint-filing";
import { retrySharePointFiling } from "@/server/sharepoint/filing/retry-sharepoint-filing";
import { runSharePointFilings } from "@/server/sharepoint/filing/run-sharepoint-filings";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
import { completeEnvelope } from "./helpers/complete-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeSharePointConnector, SHAREPOINT_VALUES } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { sentFieldEnvelope } from "./helpers/sent-field-envelope";

const GRANTS: Parameters<typeof makeVaultUser>[1] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"], ["companies", "READ"], ["companies", "UPDATE"],
];
const COMPANY_FOLDER = "Kopi Lane Holdings Pte. Ltd";
const YEAR = String(singaporeParts(new Date()).year);
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});
afterEach(() => {
  expectAllScripted();
  clearTokenCache();
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, withConnector = true) {
  const staff = await makeVaultUser(label, GRANTS);
  workspaces.push(staff.workspaceId);
  if (withConnector) await makeSharePointConnector(staff.workspaceId);
  const system = makeSystemCtx(staff.workspaceId, "SharePoint filing test", []);
  return { staff, system };
}

const rowsOf = (workspaceId: string) => db.esigningSharePointFiling.findMany({ where: { workspaceId } });
const filedName = "Share transfer (signed).pdf";

describe("queueing when an envelope completes", () => {
  it("queues one ORPHAN filing for an envelope with no company, and files it in Ad hoc signing", async () => {
    const { staff, system } = await setup("sp-orphan");
    const { drive } = installFakeDrive();
    const { envelopeId, documentId } = await completeEnvelope(staff, { withCompany: false });
    const [row] = await rowsOf(staff.workspaceId);
    expect(row).toMatchObject({ envelopeId, envelopeDocumentId: documentId, status: "PENDING", destinationKind: "ORPHAN", routingReason: "NO_COMPANY_MAPPING", intendedRelativePath: "Ad hoc signing/" + YEAR, companyId: null });
    const artifact = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, documentId, kind: "SIGNED_DOCUMENT" } });
    expect(row!.sourceSignedHash).toBe(artifact.sha256);
    expect(row!.sourceSize).toBe(artifact.byteSize);

    expect(await runSharePointFilings(system)).toEqual({ filed: 1, failed: 0 });
    const folder = drive.folderAt("Ad hoc signing/" + YEAR)!;
    const file = drive.find(folder.id, filedName)!;
    expect(file.bytes.byteLength).toBe(artifact.byteSize);
    const done = (await rowsOf(staff.workspaceId))[0]!;
    expect(done).toMatchObject({ status: "COMPLETED", uploadedItemId: file.id, uploadedFileName: filedName, claimToken: null, resolvedDestinationId: folder.id });
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILED" } })).toBe(1);

    // Safe to run again: nothing is claimed, nothing is filed twice.
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
    expect(drive.children(folder.id)).toHaveLength(1);
  });

  it("files in the company's linked folder under Signed documents › year (INTENDED)", async () => {
    const { staff, system } = await setup("sp-intended");
    const { drive } = installFakeDrive();
    const company = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, COMPANY_FOLDER);
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: company.id });
    await completeEnvelope(staff, { withCompany: true });
    const [row] = await rowsOf(staff.workspaceId);
    expect(row).toMatchObject({ destinationKind: "INTENDED", intendedCompanyFolderId: company.id, intendedRelativePath: "Signed documents/" + YEAR, companyNameSnapshot: "Kopi Lane Holdings Pte. Ltd." });
    await runSharePointFilings(system);
    expect(drive.find(drive.folderAt("Clients/" + COMPANY_FOLDER + "/Signed documents/" + YEAR)!.id, filedName)).toBeDefined();
  });

  it("sends a company with no linked folder to Ad hoc signing", async () => {
    const { staff } = await setup("sp-unmapped");
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: true });
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ destinationKind: "ORPHAN", routingReason: "NO_COMPANY_MAPPING", companyId: staff.company.id });
  });

  it("queues nothing, and the envelope still completes, without a connector, without a site, or with unreadable settings", async () => {
    const none = await setup("sp-none", false);
    await completeEnvelope(none.staff, { withCompany: false });
    expect(await rowsOf(none.staff.workspaceId)).toHaveLength(0);

    const noSite = await setup("sp-nosite", false);
    await makeSharePointConnector(noSite.staff.workspaceId, { siteId: "" });
    await completeEnvelope(noSite.staff, { withCompany: false });
    expect(await rowsOf(noSite.staff.workspaceId)).toHaveLength(0);

    const broken = await setup("sp-broken", false);
    await db.connector.create({ data: { workspaceId: broken.staff.workspaceId, type: "SHAREPOINT", name: "Microsoft 365", provider: "microsoft-graph", isDefault: true, status: "ENABLED", configEncrypted: encryptText("{not json") } });
    await completeEnvelope(broken.staff, { withCompany: false });
    expect(await rowsOf(broken.staff.workspaceId)).toHaveLength(0);
  });
});

describe("a document that went along for reading", () => {
  const filed = async (label: string, documents: { name: string; toRead?: boolean }[]) => {
    const { staff, system } = await setup(label);
    const { drive } = installFakeDrive();
    const t = await sentFieldEnvelope(staff, { order: "PARALLEL", documents, signers: [{ name: "ZZ Ravi" }], fields: documents.flatMap((one, doc) => (one.toRead ? [] : [{ signer: 0, doc, type: "SIGNATURE" as const }])) });
    await t.consent(0);
    await t.sign(0);
    expect(await runSharePointFilings(system)).toEqual({ filed: documents.length, failed: 0 });
    const audits = await db.auditLog.findMany({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILED" } });
    return { names: drive.children(drive.folderAt("Ad hoc signing/" + YEAR)!.id).map((item) => item.name).sort(), summaries: audits.map((one) => one.summary).sort() };
  };

  it("is filed as sent for reading, beside the signed one, and the trail does not call it signed", async () => {
    const { names, summaries } = await filed("sp-reading", [{ name: "ZZ Deed.pdf" }, { name: "ZZ Fee table.pdf", toRead: true }]);
    expect(names).toEqual(["ZZ Deed (signed).pdf", "ZZ Fee table (sent for reading).pdf"]);
    expect(summaries).toEqual([
      "Filed the signed copy of ZZ Deed in SharePoint as ZZ Deed (signed).pdf",
      "Filed ZZ Fee table (sent for reading) in SharePoint as ZZ Fee table (sent for reading).pdf",
    ].sort());
  });

  it("is filed as signed when it comes back and is signed, and as read once when it is read again", async () => {
    const { names } = await filed("sp-reading-back", [{ name: "ZZ Resolution (sent for reading).pdf" }, { name: "ZZ Table (sent for reading).pdf", toRead: true }]);
    expect(names).toEqual(["ZZ Resolution (signed).pdf", "ZZ Table (sent for reading).pdf"]);
  });
});

describe("filing rules", () => {
  it("sends the copy to Ad hoc signing, with the reason, when the company's folder has been deleted", async () => {
    const { staff, system } = await setup("sp-gone");
    const { drive } = installFakeDrive();
    const company = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, COMPANY_FOLDER);
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: company.id });
    await completeEnvelope(staff, { withCompany: true });
    drive.items.delete(company.id);
    await runSharePointFilings(system);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "COMPLETED", destinationKind: "ORPHAN", routingReason: "COMPANY_FOLDER_UNAVAILABLE" });
    expect(drive.find(drive.folderAt("Ad hoc signing/" + YEAR)!.id, filedName)).toBeDefined();
  });

  it("never overwrites: a name that is taken gets a suffix and the old file stays", async () => {
    const { staff, system } = await setup("sp-clash");
    const { drive } = installFakeDrive();
    const year = drive.addFolder(drive.addFolder(drive.rootId, "Ad hoc signing").id, YEAR);
    drive.addFile(year.id, filedName, await makePdfBytes(["somebody else's file"]));
    await completeEnvelope(staff, { withCompany: false });
    await runSharePointFilings(system);
    expect(drive.children(year.id).map((item) => item.name).sort()).toEqual(["Share transfer (signed) (2).pdf", filedName]);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "COMPLETED", targetFileName: "Share transfer (signed) (2).pdf" });
  });

  it("takes its own upload as done when the answer was lost and the repeat got 409", async () => {
    const { staff, system } = await setup("sp-lost-answer");
    const { drive } = installFakeDrive();
    drive.loseReplyFor.add(filedName);
    await completeEnvelope(staff, { withCompany: false });
    await runSharePointFilings(system);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "COMPLETED", uploadedFileName: filedName });
    expect(drive.children(drive.folderAt("Ad hoc signing/" + YEAR)!.id)).toHaveLength(1);
  });

  it("sends a copy that changed since it was queued to a person, and uploads nothing", async () => {
    const { staff, system } = await setup("sp-changed");
    const { drive } = installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSignedHash: "0".repeat(64) } });
    await runSharePointFilings(system);
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "REVIEW_REQUIRED", lastErrorCode: "needs_review" });
    expect(drive.folderAt("Ad hoc signing")).toBeUndefined();
  });
});

describe("retries and limits", () => {
  it("waits with backoff after a server error, then gives up for good after the limit, without keeping a token in the message", async () => {
    const { staff, system } = await setup("sp-retry");
    const { fake } = installFakeDrive();
    fake.on("GET", "/drives/drive-1/items/*", { status: 500 });
    await completeEnvelope(staff, { withCompany: false });
    await runSharePointFilings(system);
    const first = (await rowsOf(staff.workspaceId))[0]!;
    expect(first).toMatchObject({ status: "FAILED_RETRYABLE", attempts: 1, claimToken: null });
    expect(first.availableAt.getTime()).toBeGreaterThan(Date.now() + 30_000);
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });

    for (let attempt = 2; attempt <= 6; attempt++) {
      await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { availableAt: new Date(0) } });
      await runSharePointFilings(system);
    }
    const last = (await rowsOf(staff.workspaceId))[0]!;
    expect(last).toMatchObject({ status: "FAILED_PERMANENT", attempts: 6, lastErrorCode: "graph_500" });
    expect(JSON.stringify(last)).not.toContain("fake-token");
    expect(JSON.stringify(last)).not.toContain(SHAREPOINT_VALUES.clientSecret);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SHAREPOINT_FILING_FAILED" } })).toBe(1);
  });

  it("sends a refusal such as 403 to a person after the limit", async () => {
    const { staff, system } = await setup("sp-403");
    const { fake } = installFakeDrive();
    fake.on("GET", "/drives/drive-1/items/*", graphErrorReply(403, "accessDenied"));
    await completeEnvelope(staff, { withCompany: false });
    for (let attempt = 1; attempt <= 6; attempt++) {
      await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { availableAt: new Date(0) } });
      await runSharePointFilings(system);
    }
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "REVIEW_REQUIRED", attempts: 6, lastErrorCode: "graph_403" });
  });
});

describe("claim and lease", () => {
  it("lets one worker hold a filing, takes it over only after the lease ends, and ignores a worker that lost it", async () => {
    const { staff, system } = await setup("sp-lease");
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    const [first] = await claimFilingRows(system);
    expect(first).toMatchObject({ status: "PROCESSING", attempts: 1 });
    expect(first!.claimToken).toBeTruthy();
    expect(first!.leaseExpiresAt!.getTime()).toBeGreaterThan(Date.now());
    expect(await claimFilingRows(system)).toHaveLength(0);

    await db.esigningSharePointFiling.update({ where: { id: first!.id }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });
    const [second] = await claimFilingRows(system);
    expect(second!.claimToken).not.toBe(first!.claimToken);
    expect(second!.attempts).toBe(2);

    await recordFilingFailure(system, first!, new Error("late"));
    const now = (await rowsOf(staff.workspaceId))[0]!;
    expect(now).toMatchObject({ status: "PROCESSING", claimToken: second!.claimToken });
  });
});

describe("filings brought over from Oakcloud", () => {
  it("are history: not in the list and not retried", async () => {
    const { staff, system } = await setup("sp-migrated");
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await db.esigningSharePointFiling.updateMany({
      where: { workspaceId: staff.workspaceId },
      data: { status: "FAILED_PERMANENT", lastError: "Migrated from Oakcloud while unfinished; it will not be sent or retried." },
    });
    expect(await listSharePointFilings(staff.ctx)).toHaveLength(0);
    const [row] = await rowsOf(staff.workspaceId);
    await expect(retrySharePointFiling(staff.ctx, { filingId: row!.id })).rejects.toThrow(/brought over from Oakcloud/);
    expect(await runSharePointFilings(system)).toEqual({ filed: 0, failed: 0 });
  });
});

describe("the status list: retry and resolve", () => {
  it("lists what is stuck, retries it, and closes it with a note; each needs e-signing permission", async () => {
    const { staff, system } = await setup("sp-list");
    installFakeDrive();
    await completeEnvelope(staff, { withCompany: false });
    await db.esigningSharePointFiling.updateMany({ where: { workspaceId: staff.workspaceId }, data: { sourceSignedHash: "0".repeat(64) } });
    await runSharePointFilings(system);
    const [listed] = await listSharePointFilings(staff.ctx);
    expect(listed).toMatchObject({ status: "REVIEW_REQUIRED", documentTitle: "Share transfer", destination: "Ad hoc signing" });

    const readOnly = personCtx(staff.userId, staff.workspaceId, (await makeRole(staff.workspaceId, [["esigning", "READ"]])).id);
    await expect(retrySharePointFiling(readOnly, { filingId: listed!.id })).rejects.toBeInstanceOf(PermissionError);
    await expect(resolveSharePointFiling(readOnly, { filingId: listed!.id, note: "Filed by hand" })).rejects.toBeInstanceOf(PermissionError);
    const noAccess = personCtx(staff.userId, staff.workspaceId, (await makeRole(staff.workspaceId, [])).id);
    await expect(listSharePointFilings(noAccess)).rejects.toBeInstanceOf(PermissionError);

    await retrySharePointFiling(staff.ctx, { filingId: listed!.id });
    expect((await rowsOf(staff.workspaceId))[0]).toMatchObject({ status: "PENDING", attempts: 0, lastError: null });
    await expect(resolveSharePointFiling(staff.ctx, { filingId: listed!.id, note: "Filed by hand" })).rejects.toThrow(/needs review or was given up/);

    await runSharePointFilings(system);
    await resolveSharePointFiling(staff.ctx, { filingId: listed!.id, note: "Filed by hand" });
    const closed = (await rowsOf(staff.workspaceId))[0]!;
    expect(closed).toMatchObject({ status: "REVIEW_REQUIRED", resolutionNote: "Filed by hand", resolvedById: staff.userId });
    expect(await listSharePointFilings(staff.ctx)).toHaveLength(0);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: { in: ["ESIGNING_SHAREPOINT_FILING_RETRIED", "ESIGNING_SHAREPOINT_FILING_RESOLVED"] } } })).toBe(2);
  });
});
