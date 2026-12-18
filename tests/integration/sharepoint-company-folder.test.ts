import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { createCompanyFolder } from "@/server/sharepoint/create-company-folder";
import { createLibraryFolder } from "@/server/sharepoint/create-library-folder";
import { findCompanyFolderCandidates } from "@/server/sharepoint/find-company-folder-candidates";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { unlinkCompanyFolder } from "@/server/sharepoint/unlink-company-folder";
import { verifyCompanyFolder } from "@/server/sharepoint/verify-company-folder";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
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

  it("links a folder at any depth under Clients, and refuses a file, a folder outside it, Clients itself, a made-up ID and a second company", async () => {
    const staff = await setup("cf-refuse");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const nested = drive.addFolder(drive.addFolder(clients.id, "Kopi Lane Holdings").id, "Signed documents");
    const file = drive.addFile(clients.id, "x.pdf", new Uint8Array(3));
    const other = drive.addFolder(drive.rootId, "Elsewhere");
    for (const id of [file.id, other.id, clients.id, drive.rootId, "no-such-item"]) {
      await expect(linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: id })).rejects.toBeInstanceOf(ConflictError);
    }
    expect(await folderRow(staff.company.id)).toBeNull();
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: nested.id });
    expect((await folderRow(staff.company.id))!.folderItemId).toBe(nested.id);

    const shared = drive.addFolder(clients.id, "Shared Name");
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: shared.id });
    const second = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900001A", name: "ZZ Test Pte. Ltd." } });
    await expect(linkCompanyFolder(staff.ctx, { companyId: second.id, folderItemId: shared.id })).rejects.toThrow(/already linked to another company/);
  });

  it("refuses a folder that holds another company's folder, but not one whose name only starts the same", async () => {
    const staff = await setup("cf-holds");
    const { drive } = installFakeDrive();
    const group = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "ZZ Group");
    const theirs = drive.addFolder(group.id, "ZZ Member");
    const lookalike = drive.addFolder(drive.find(group.parentId!, "ZZ Group")!.parentId!, "ZZ Group 2");
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900005E", name: "ZZ Member Pte. Ltd." } });
    await linkCompanyFolder(staff.ctx, { companyId: other.id, folderItemId: theirs.id });
    await expect(linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: group.id })).rejects.toThrow(/holds other companies' folders/);
    const second = drive.addFolder(group.parentId!, "ZZ Group 2");
    expect(lookalike).toBeDefined();
    await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: second.id });
    expect((await folderRow(staff.company.id))!.folderName).toBe("ZZ Group 2");
  });

  it("refuses to link or make a folder inside another company's folder", async () => {
    const staff = await setup("cf-inside");
    const { drive, fake } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const theirs = drive.addFolder(clients.id, "ZZ Member");
    const sub = drive.addFolder(theirs.id, "Signed documents");
    const deeper = drive.addFolder(sub.id, "2026");
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900006F", name: "ZZ Member Pte. Ltd." } });
    await linkCompanyFolder(staff.ctx, { companyId: other.id, folderItemId: theirs.id });
    for (const id of [sub.id, deeper.id]) {
      await expect(linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: id })).rejects.toThrow(/belongs to another company/);
    }
    for (const id of [theirs.id, sub.id]) {
      await expect(createLibraryFolder(staff.ctx, { companyId: staff.company.id, parentItemId: id, name: "ZZ New" })).rejects.toThrow(/belongs to another company/);
    }
    expect(fake.requests.filter((request) => request.kind !== "token" && request.method === "POST")).toHaveLength(0);
    expect(await folderRow(staff.company.id)).toBeNull();
    // The company whose folder it is may still make folders in it.
    await createLibraryFolder(staff.ctx, { companyId: other.id, parentItemId: theirs.id, name: "ZZ Own" });
    expect((await folderRow(other.id))!.folderName).toBe("ZZ Own");
  });

  it("makes nothing under a clients folder that sits in another company's linked folder", async () => {
    const staff = await setup("cf-wrapped");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900007G", name: "ZZ Wide Pte. Ltd." } });
    await linkCompanyFolder(staff.ctx, { companyId: other.id, folderItemId: drive.addFolder(clients.id, "ZZ Wide").id });
    // A link brought over from elsewhere may name the clients folder itself.
    const address = (await folderRow(other.id))!.folderWebUrl.replace(/\/[^/]*$/, "");
    await db.companySharePointFolder.updateMany({ where: { companyId: other.id }, data: { folderWebUrl: address } });
    await expect(createCompanyFolder(staff.ctx, { companyId: staff.company.id })).rejects.toThrow(/belongs to another company/);
    expect(drive.folderAt("Clients/Kopi Lane Holdings Pte. Ltd")).toBeUndefined();
  });

  it("uses the clients folder named in the connector setting, for suggestions, creating and linking", async () => {
    const staff = await setup("cf-setting", false);
    await makeSharePointConnector(staff.workspaceId, { clientsFolder: "Operations/0. ZZ Client Files" });
    const { drive } = installFakeDrive();
    const unused = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "Kopi Lane Holdings");
    const root = drive.addFolder(drive.addFolder(drive.rootId, "Operations").id, "0. ZZ Client Files");
    await expect(linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: unused.id })).rejects.toThrow(/Choose a folder inside Operations › 0. ZZ Client Files/);
    expect(await findCompanyFolderCandidates(staff.ctx, { companyId: staff.company.id })).toMatchObject({ clientsName: "Operations › 0. ZZ Client Files", suggestedExists: false, choices: [] });
    await createCompanyFolder(staff.ctx, { companyId: staff.company.id });
    const made = drive.folderAt("Operations/0. ZZ Client Files/Kopi Lane Holdings Pte. Ltd")!;
    expect(made.parentId).toBe(root.id);
    expect(await findCompanyFolderCandidates(staff.ctx, { companyId: staff.company.id })).toMatchObject({ suggestedExists: true, linkedFolderId: made.id });
  });

  it("creates Clients › the company name (a safe name), and records a folder that is already there as linked", async () => {
    const staff = await setup("cf-create");
    const { drive } = installFakeDrive();
    const odd = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900002B", name: "Smith & Sons #1 (O'Brien) Pte. Ltd." } });
    await createCompanyFolder(staff.ctx, { companyId: odd.id });
    expect(drive.folderAt("Clients/Smith & Sons #1 (O'Brien) Pte. Ltd")).toBeDefined();
    expect((await folderRow(odd.id))!.folderName).toBe("Smith & Sons #1 (O'Brien) Pte. Ltd");

    const existing = drive.addFolder(drive.folderAt("Clients")!.id, "Kopi Lane Holdings Pte. Ltd");
    await createCompanyFolder(staff.ctx, { companyId: staff.company.id });
    expect((await folderRow(staff.company.id))!.folderItemId).toBe(existing.id);
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_CREATED")).toBe(1);
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_LINKED")).toBe(1);
  });

  it("records a folder someone else made at the same moment as linked, not created", async () => {
    const staff = await setup("cf-clash");
    const { fake, drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    fake.on("POST", "/drives/" + drive.driveId + "/items/*", () => {
      drive.addFolder(clients.id, "Kopi Lane Holdings Pte. Ltd");
      return graphErrorReply(409, "nameAlreadyExists");
    });
    await createCompanyFolder(staff.ctx, { companyId: staff.company.id });
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_LINKED")).toBe(1);
    expect(await audits(staff.workspaceId, "COMPANY_SHAREPOINT_FOLDER_CREATED")).toBe(0);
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
