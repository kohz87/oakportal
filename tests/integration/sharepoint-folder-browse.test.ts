import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { browseLibraryFolders } from "@/server/sharepoint/browse-library-folders";
import { createLibraryFolder } from "@/server/sharepoint/create-library-folder";
import { searchLibraryFolders } from "@/server/sharepoint/search-library-folders";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const workspaces: string[] = [];
const LABEL = "ZZ Shared – Documents";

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

// A workspace whose person holds the grants given, with the SharePoint connector set up and a company to link.
async function setup(label: string, grants: [string, "READ" | "UPDATE"][] = [["companies", "READ"], ["companies", "UPDATE"]]) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "ZZ UX TEST Person" });
  await makeMembership(user.id, ws.id, role.id);
  const connector = await makeSharePointConnector(ws.id);
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "ZZUXBROWSE" + label.slice(-4), name: "ZZ UX TEST Kopi Pte. Ltd." } });
  return { workspaceId: ws.id, connectorId: connector.id, company, ctx: personCtx(user.id, ws.id, role.id) };
}

// The company's link, written as the link service writes it (one folder per company in the drive).
async function linkFolder(staff: Awaited<ReturnType<typeof setup>>, driveId: string, folderId: string, name: string) {
  await db.companySharePointFolder.create({
    data: {
      workspaceId: staff.workspaceId,
      companyId: staff.company.id,
      connectorId: staff.connectorId,
      driveId,
      folderItemId: folderId,
      folderName: name,
      folderWebUrl: "https://firm.sharepoint.example/sites/ops/Shared%20Documents/Clients/" + encodeURIComponent(name),
      lastVerifiedAt: new Date(),
      verifiedById: null,
    },
  });
}

// The library: Clients holds two client folders and a file; ZZ UX TEST Kopi holds a sub folder. The folder tree is the fake drive's.
describe("browsing and searching a company's SharePoint folders", () => {
  it("starts inside Clients when nothing is linked, with the path plain above Clients", async () => {
    const staff = await setup("browse-start");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    drive.addFolder(clients.id, "ZZ UX TEST Alpha");
    drive.addFolder(clients.id, "ZZ UX TEST Kopi");
    drive.addFile(clients.id, "ZZ UX TEST notes.pdf", new Uint8Array(3));
    const listing = await browseLibraryFolders(staff.ctx, { companyId: staff.company.id, page: 1 });
    expect(listing.folder.id).toBe(clients.id);
    expect(listing.trail.map((crumb) => crumb.name)).toEqual([LABEL, "Clients"]);
    expect(listing.trail[0]!.plain).toBe(true);
    expect(listing.trail[1]!.plain).toBe(false);
    expect(listing.folders.map((folder) => folder.name)).toEqual(["ZZ UX TEST Alpha", "ZZ UX TEST Kopi"]);
  });

  it("starts at the parent of the linked folder, and marks that folder as linked", async () => {
    const staff = await setup("browse-linked");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const kopi = drive.addFolder(clients.id, "ZZ UX TEST Kopi");
    await linkFolder(staff, drive.driveId, kopi.id, kopi.name);
    const listing = await browseLibraryFolders(staff.ctx, { companyId: staff.company.id, page: 1 });
    expect(listing.folder.id).toBe(clients.id);
    expect(listing.folders.find((folder) => folder.id === kopi.id)).toMatchObject({ linked: true, linkable: true });
  });

  it("refuses when the library has no Clients folder yet", async () => {
    const staff = await setup("browse-none");
    installFakeDrive();
    await expect(browseLibraryFolders(staff.ctx, { companyId: staff.company.id, page: 1 })).rejects.toBeInstanceOf(ConflictError);
  });

  it("browses a folder inside Clients, and refuses one above it or a file", async () => {
    const staff = await setup("browse-inside");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const kopi = drive.addFolder(clients.id, "ZZ UX TEST Kopi");
    const kycc = drive.addFolder(kopi.id, "0a. ZZ Checks");
    const file = drive.addFile(clients.id, "ZZ UX TEST notes.pdf", new Uint8Array(3));
    const inside = await browseLibraryFolders(staff.ctx, { companyId: staff.company.id, folderItemId: kycc.id, page: 1 });
    expect(inside.trail.map((crumb) => crumb.name)).toEqual([LABEL, "Clients", "ZZ UX TEST Kopi", "0a. ZZ Checks"]);
    expect(inside.trail.map((crumb) => crumb.plain)).toEqual([true, false, false, false]);
    await expect(browseLibraryFolders(staff.ctx, { companyId: staff.company.id, folderItemId: drive.rootId, page: 1 })).rejects.toBeInstanceOf(ConflictError);
    await expect(browseLibraryFolders(staff.ctx, { companyId: staff.company.id, folderItemId: file.id, page: 1 })).rejects.toBeInstanceOf(ConflictError);
  });

  it("keeps browse, search and create inside Clients: a folder beside it is never shown or written to", async () => {
    const staff = await setup("browse-beside");
    const { fake, drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const mine = drive.addFolder(clients.id, "ZZ UX TEST Kopi");
    const beside = drive.addFolder(drive.addFolder(drive.rootId, "ZZ Accounts").id, "ZZ UX TEST Kopi ledgers");
    await expect(browseLibraryFolders(staff.ctx, { companyId: staff.company.id, folderItemId: beside.id, page: 1 })).rejects.toBeInstanceOf(ConflictError);
    // The fake's search answers matches from the whole library, without paths, as Graph may.
    const search = await searchLibraryFolders(staff.ctx, { companyId: staff.company.id, query: "kopi" });
    expect(search.hits.map((hit) => hit.id)).toEqual([mine.id]);
    await expect(createLibraryFolder(staff.ctx, { companyId: staff.company.id, parentItemId: beside.id, name: "ZZ UX TEST New" })).rejects.toBeInstanceOf(ConflictError);
    expect(fake.requests.filter((request) => request.kind !== "token" && request.method === "POST")).toHaveLength(0);
  });

  it("reads the path and the library's name only when asked, not for another page", async () => {
    const staff = await setup("browse-quick");
    const { fake, drive } = installFakeDrive();
    const kopi = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "ZZ UX TEST Kopi");
    const page = await browseLibraryFolders(staff.ctx, { companyId: staff.company.id, folderItemId: kopi.id, page: 2, withTrail: false });
    expect(page.trail).toEqual([]);
    expect(fake.requests.filter((request) => /\$select=(displayName|name)$/.test(request.url))).toEqual([]);
  });

  it("says the search was cut short when some hits could not be placed", async () => {
    const staff = await setup("browse-cut");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    // 51 matches, each in its own folder: the fake gives no paths, so each needs its parent read, and only 50 are.
    for (let number = 1; number <= 51; number++) drive.addFolder(drive.addFolder(clients.id, "ZZ Group " + number).id, "ZZ UX TEST Match " + number);
    const search = await searchLibraryFolders(staff.ctx, { companyId: staff.company.id, query: "match" });
    expect(search.hits).toHaveLength(50);
    expect(search.truncated).toBe(true);
  });

  it("refuses a folder that someone else makes between the look and the create", async () => {
    const staff = await setup("browse-clash");
    const { fake, drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    fake.on("POST", "/drives/" + drive.driveId + "/items/*", () => {
      drive.addFolder(clients.id, "ZZ UX TEST New");
      return graphErrorReply(409, "nameAlreadyExists");
    });
    await expect(createLibraryFolder(staff.ctx, { companyId: staff.company.id, parentItemId: clients.id, name: "ZZ UX TEST New" })).rejects.toThrow(/already a folder or file/);
    expect(await db.companySharePointFolder.findFirst({ where: { companyId: staff.company.id } })).toBeNull();
  });

  it("pages a folder with 23 sub folders, ten at a time", async () => {
    const staff = await setup("browse-pages");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const bulk = drive.addFolder(clients.id, "ZZ UX TEST Bulk");
    for (let number = 1; number <= 23; number++) drive.addFolder(bulk.id, "ZZ UX TEST Folder " + String(number).padStart(2, "0"));
    const first = await browseLibraryFolders(staff.ctx, { companyId: staff.company.id, folderItemId: bulk.id, page: 1 });
    const last = await browseLibraryFolders(staff.ctx, { companyId: staff.company.id, folderItemId: bulk.id, page: 3 });
    expect(first).toMatchObject({ total: 23, page: 1, pageSize: 10 });
    expect(first.folders).toHaveLength(10);
    expect(last.folders).toHaveLength(3);
  });

  it("finds a folder by name inside Clients, with its path, and never returns files", async () => {
    const staff = await setup("browse-search");
    const { fake, drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    const kopi = drive.addFolder(clients.id, "ZZ UX TEST Kopi");
    drive.addFile(clients.id, "kopi notes.pdf", new Uint8Array(3));
    const search = await searchLibraryFolders(staff.ctx, { companyId: staff.company.id, query: "kopi" });
    expect(search.hits.map((hit) => hit.id)).toEqual([kopi.id]);
    expect(search.hits[0]!.path).toBe(LABEL + " / Clients");
    expect(fake.requests.some((request) => request.path.includes("/items/" + clients.id + "/search"))).toBe(true);
    await expect(searchLibraryFolders(staff.ctx, { companyId: staff.company.id, query: "k" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("makes a folder with a typed name inside Clients, links the company to it, and audits it once", async () => {
    const staff = await setup("browse-create");
    const { drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    await createLibraryFolder(staff.ctx, { companyId: staff.company.id, parentItemId: clients.id, name: "ZZ UX TEST New" });
    const made = drive.find(clients.id, "ZZ UX TEST New");
    expect(made?.isFolder).toBe(true);
    const link = await db.companySharePointFolder.findFirst({ where: { companyId: staff.company.id } });
    expect(link?.folderItemId).toBe(made?.id);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "COMPANY_SHAREPOINT_FOLDER_CREATED" } })).toBe(1);
  });

  it("refuses a name that exists or that SharePoint would change, without sending a request", async () => {
    const staff = await setup("browse-refuse");
    const { fake, drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    drive.addFolder(clients.id, "ZZ UX TEST Alpha");
    await expect(createLibraryFolder(staff.ctx, { companyId: staff.company.id, parentItemId: clients.id, name: "ZZ UX TEST Alpha" })).rejects.toBeInstanceOf(ConflictError);
    await expect(createLibraryFolder(staff.ctx, { companyId: staff.company.id, parentItemId: clients.id, name: "a/b" })).rejects.toBeInstanceOf(ConflictError);
    expect(fake.requests.filter((request) => request.kind !== "token" && request.method === "POST")).toHaveLength(0);
    expect(await db.companySharePointFolder.findFirst({ where: { companyId: staff.company.id } })).toBeNull();
  });

  it("refuses a person who may only read companies, before any SharePoint request", async () => {
    const reader = await setup("browse-reader", [["companies", "READ"]]);
    const { fake, drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    await expect(browseLibraryFolders(reader.ctx, { companyId: reader.company.id, page: 1 })).rejects.toBeInstanceOf(PermissionError);
    await expect(searchLibraryFolders(reader.ctx, { companyId: reader.company.id, query: "kopi" })).rejects.toBeInstanceOf(PermissionError);
    await expect(createLibraryFolder(reader.ctx, { companyId: reader.company.id, parentItemId: clients.id, name: "ZZ UX TEST New" })).rejects.toBeInstanceOf(PermissionError);
    expect(fake.requests).toHaveLength(0);
  });

  it("shows a refused create in plain words and writes no link", async () => {
    const staff = await setup("browse-403");
    const { fake, drive } = installFakeDrive();
    const clients = drive.addFolder(drive.rootId, "Clients");
    fake.on("POST", "/drives/" + drive.driveId + "/items/*", graphErrorReply(403, "accessDenied"));
    await expect(createLibraryFolder(staff.ctx, { companyId: staff.company.id, parentItemId: clients.id, name: "ZZ UX TEST New" })).rejects.toBeInstanceOf(ConflictError);
    expect(await db.companySharePointFolder.findFirst({ where: { companyId: staff.company.id } })).toBeNull();
  });
});
