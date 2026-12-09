import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { createCompanyFolder } from "@/server/sharepoint/create-company-folder";
import { findCompanyFolderCandidates } from "@/server/sharepoint/find-company-folder-candidates";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { unlinkCompanyFolder } from "@/server/sharepoint/unlink-company-folder";
import { verifyCompanyFolder } from "@/server/sharepoint/verify-company-folder";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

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
});

async function setup(label: string, withConnector = true) {
  const staff = await makeVaultUser(label, [["companies", "READ"], ["companies", "UPDATE"]]);
  workspaces.push(staff.workspaceId);
  if (withConnector) await makeSharePointConnector(staff.workspaceId);
  return staff;
}

const folderRow = (companyId: string) => db.companySharePointFolder.findFirst({ where: { companyId } });
const audits = (workspaceId: string, action: string) => db.auditLog.count({ where: { workspaceId, action } });

describe("finding the company's folder", () => {
  it("lists the folders under Clients that look like the company, the exact name first", async () => {
    const staff = await setup("cf-find");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    drive.addFolder(clients.id, "Kopi Lane Holdings (old)");
    drive.addFolder(clients.id, "Kopi Lane Holdings Pte. Ltd");
    drive.addFolder(clients.id, "Unrelated Trading");
    drive.addFile(clients.id, "Kopi Lane Holdings notes.pdf", new Uint8Array(3));
    const found = await findCompanyFolderCandidates(staff.ctx, { companyId: staff.company.id });
    expect(found.searchTerm).toBe("Kopi Lane Holdings");
    expect(found.choices.map((choice) => choice.name)).toEqual(["Kopi Lane Holdings Pte. Ltd", "Kopi Lane Holdings (old)"]);
    expect(found.newFolderName).toBe("Kopi Lane Holdings Pte. Ltd");
  });

  it("says there is no Clients folder yet, and refuses without a SharePoint site or without permission", async () => {
    const staff = await setup("cf-none");
    installFakeDrive();
    expect(await findCompanyFolderCandidates(staff.ctx, { companyId: staff.company.id })).toMatchObject({ hasClientsFolder: false, choices: [] });
    const reader = personCtx(staff.userId, staff.workspaceId, (await makeRole(staff.workspaceId, [["companies", "READ"]])).id);
    await expect(findCompanyFolderCandidates(reader, { companyId: staff.company.id })).rejects.toBeInstanceOf(PermissionError);

    const bare = await setup("cf-bare", false);
    await expect(findCompanyFolderCandidates(bare.ctx, { companyId: bare.company.id })).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("linking, creating, unlinking and checking", () => {
  it("links a picked folder with who checked it and when, and writes the audit entry", async () => {
    const staff = await setup("cf-link");
    const { drive } = installFakeDrive();
    const folder = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "Kopi Lane Holdings");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: folder.id });
    expect(await folderRow(staff.company.id)).toMatchObject({ driveId: "drive-1", folderItemId: folder.id, folderName: "Kopi Lane Holdings", verifiedById: staff.userId });
    expect((await folderRow(staff.company.id))!.lastVerifiedAt).toBeInstanceOf(Date);
    expect((await folderRow(staff.company.id))!.folderWebUrl).toMatch(/^https:\/\//);
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_LINKED")).toBe(1);
  });

  it("refuses a file, a folder that is not directly under Clients, a made-up ID, and a second company on the same folder", async () => {
    const staff = await setup("cf-refuse");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const nested = drive.addFolder(drive.addFolder(clients.id, "Kopi Lane Holdings").id, "Signed documents");
    const file = drive.addFile(clients.id, "x.pdf", new Uint8Array(3));
    const other = drive.addFolder(drive.rootId, "Elsewhere");
    for (const id of [nested.id, file.id, other.id, "no-such-item"]) {
      await expect(linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: id })).rejects.toBeInstanceOf(ConflictError);
    }
    expect(await folderRow(staff.company.id)).toBeNull();

    const shared = drive.addFolder(clients.id, "Shared Name");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: shared.id });
    const second = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900001A", name: "ZZ Test Pte. Ltd." } });
    await expect(linkCompanyFolder(staff.ctx, { companyId: second.id, folderItemId: shared.id })).rejects.toThrow(/already linked to another company/);
  });

  it("creates Clients › the company name (a safe name), and uses a folder that is already there", async () => {
    const staff = await setup("cf-create");
    const { drive } = installFakeDrive();
    const odd = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900002B", name: "Smith & Sons #1 (O'Brien) Pte. Ltd." } });
    await createCompanyFolder(staff.ctx, { companyId: odd.id });
    expect(drive.folderAt("Clients/Smith & Sons #1 (O'Brien) Pte. Ltd")).toBeDefined();
    expect((await folderRow(odd.id))!.folderName).toBe("Smith & Sons #1 (O'Brien) Pte. Ltd");

    const existing = drive.addFolder(drive.folderAt("Clients")!.id, "Kopi Lane Holdings Pte. Ltd");
    await createCompanyFolder(staff.ctx, { companyId: staff.company.id });
    expect((await folderRow(staff.company.id))!.folderItemId).toBe(existing.id);
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_CREATED")).toBe(2);
  });

  it("unlinks without touching the folder, and a person without the company update permission can do nothing", async () => {
    const staff = await setup("cf-unlink");
    const { drive } = installFakeDrive();
    const folder = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "Kopi Lane Holdings");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: folder.id });
    const reader = personCtx(staff.userId, staff.workspaceId, (await makeRole(staff.workspaceId, [["companies", "READ"]])).id);
    for (const task of [
      () => unlinkCompanyFolder(reader, { companyId: staff.company.id }),
      () => verifyCompanyFolder(reader, { companyId: staff.company.id }),
      () => linkCompanyFolder(reader, { companyId: staff.company.id, folderItemId: folder.id }),
      () => createCompanyFolder(reader, { companyId: staff.company.id }),
    ]) await expect(task()).rejects.toBeInstanceOf(PermissionError);

    await unlinkCompanyFolder(staff.ctx, { companyId: staff.company.id });
    expect(await folderRow(staff.company.id)).toBeNull();
    expect(drive.items.has(folder.id)).toBe(true);
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_UNLINKED")).toBe(1);
    await expect(unlinkCompanyFolder(staff.ctx, { companyId: staff.company.id })).rejects.toThrow(/no linked/);
  });

  it("re-verifies: a renamed folder gets its new name, a deleted one is reported and kept", async () => {
    const staff = await setup("cf-verify");
    const { drive } = installFakeDrive();
    const folder = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "Kopi Lane Holdings");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: folder.id });
    folder.name = "Kopi Lane Holdings 2";
    await verifyCompanyFolder(staff.ctx, { companyId: staff.company.id });
    expect((await folderRow(staff.company.id))!.folderName).toBe("Kopi Lane Holdings 2");
    drive.items.delete(folder.id);
    await expect(verifyCompanyFolder(staff.ctx, { companyId: staff.company.id })).rejects.toThrow(/no longer in SharePoint/);
    expect(await folderRow(staff.company.id)).not.toBeNull();
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_VERIFIED")).toBe(1);
  });
});
