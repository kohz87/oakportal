import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ConflictError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { closeStaleGeneratedFiling } from "@/server/sharepoint/filing/close-stale-generated-filing";
import { retrySharePointFiling } from "@/server/sharepoint/filing/retry-sharepoint-filing";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeDraftDocument } from "./helpers/make-draft-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

// Lets one test make closeStaleGeneratedFiling answer "lost", as it does when the row changes under it.
const forced = vi.hoisted(() => ({ lost: false }));
vi.mock("@/server/sharepoint/filing/close-stale-generated-filing", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/sharepoint/filing/close-stale-generated-filing")>();
  return { closeStaleGeneratedFiling: (...args: Parameters<typeof real.closeStaleGeneratedFiling>) => (forced.lost ? Promise.resolve("lost" as const) : real.closeStaleGeneratedFiling(...args)) };
});

const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"], ["generation", "UPDATE"], ["generation", "CREATE"], ["templates", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["esigning", "READ"], ["esigning", "UPDATE"], ["companies", "READ"], ["companies", "UPDATE"],
];
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
afterEach(() => {
  forced.lost = false;
  expectAllScripted();
  clearTokenCache();
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
}, 120_000);

async function finalisedDocument(label: string) {
  const staff = await makeVaultUser(label, GRANTS);
  workspaces.push(staff.workspaceId);
  await makeSharePointConnector(staff.workspaceId);
  const { drive } = installFakeDrive();
  const folder = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "Kopi Lane Holdings Pte. Ltd");
  await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: folder.id });
  const doc = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title: "Race letter", pdf: await makePdfBytes(["Race letter"]) });
  await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
  const row = await db.esigningSharePointFiling.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, generatedDocumentId: doc.id } });
  return { staff, doc, row, system: makeSystemCtx(staff.workspaceId, "Filing race test", []) };
}
const auditCount = (workspaceId: string) => db.auditLog.count({ where: { workspaceId, action: { in: ["ESIGNING_SHAREPOINT_FILING_CLOSED", "ESIGNING_SHAREPOINT_FILING_REVIEW", "ESIGNING_SHAREPOINT_FILING_RETRIED"] } } });

describe("a stale filing that changed under the closing", () => {
  it("is reported as lost, and nothing is changed or audited", async () => {
    const { staff, doc, row, system } = await finalisedDocument("gfr-lost");
    await db.generatedDocument.update({ where: { id: doc.id }, data: { revision: { increment: 1 } } });
    forced.lost = false;
    expect(await closeStaleGeneratedFiling(system, { ...row, claimToken: "someone-else" })).toBe("lost");
    expect(await auditCount(staff.workspaceId)).toBe(0);
    expect(await db.esigningSharePointFiling.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({ status: "PENDING", resolvedAt: null });
  });

  it("makes Retry refuse, not queue the filing again", async () => {
    const { staff, row } = await finalisedDocument("gfr-retry-lost");
    await db.esigningSharePointFiling.update({ where: { id: row.id }, data: { status: "REVIEW_REQUIRED" } });
    forced.lost = true;
    await expect(retrySharePointFiling(staff.ctx, { filingId: row.id })).rejects.toBeInstanceOf(ConflictError);
    expect(await db.esigningSharePointFiling.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({ status: "REVIEW_REQUIRED" });
    expect(await auditCount(staff.workspaceId)).toBe(0);
  });
});
