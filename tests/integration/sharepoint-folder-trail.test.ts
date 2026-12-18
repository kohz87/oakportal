import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { loadFolderTrail } from "@/server/sharepoint/load-folder-trail";
import { openSharePointOrRefuse } from "@/server/sharepoint/open-sharepoint-or-refuse";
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

// The crumbs above a folder: the library's top folder first (named by its site and library), then each folder down to the one given.
describe("the folder trail of a SharePoint item", () => {
  it("is just the library's top folder for the top folder itself", async () => {
    const ws = await makeWorkspace("trail-root");
    workspaces.push(ws.id);
    const role = await makeRole(ws.id, [["companies", "READ"]]);
    const user = await makeUser({ name: "ZZ UX TEST Person" });
    await makeMembership(user.id, ws.id, role.id);
    await makeSharePointConnector(ws.id);
    const { drive, fake } = installFakeDrive();
    fake.on("GET", "/sites/:site", { json: { displayName: "ZZ Shared" } });
    fake.on("GET", "/drives/:drive", { json: { name: "Documents" } });
    const access = await openSharePointOrRefuse(personCtx(user.id, ws.id, role.id));
    const top = await getDriveItem(access, drive.rootId);
    expect(await loadFolderTrail(access, top!)).toEqual([{ id: "root", name: "ZZ Shared – Documents" }]);
  });

  it("walks down through Clients and the client folder to a sub folder", async () => {
    const ws = await makeWorkspace("trail-deep");
    workspaces.push(ws.id);
    const role = await makeRole(ws.id, [["companies", "READ"]]);
    const user = await makeUser({ name: "ZZ UX TEST Person" });
    await makeMembership(user.id, ws.id, role.id);
    await makeSharePointConnector(ws.id);
    const { drive, fake } = installFakeDrive();
    fake.on("GET", "/sites/:site", { json: { displayName: "ZZ Shared" } });
    fake.on("GET", "/drives/:drive", { json: { name: "Documents" } });
    const clients = drive.addFolder(drive.rootId, "Clients");
    const client = drive.addFolder(clients.id, "ZZ UX TEST Pte. Ltd");
    const kycc = drive.addFolder(client.id, "0a. ZZ Checks");
    const access = await openSharePointOrRefuse(personCtx(user.id, ws.id, role.id));
    const folder = await getDriveItem(access, kycc.id);
    const trail = await loadFolderTrail(access, folder!);
    expect(trail.map((crumb) => crumb.id)).toEqual(["root", clients.id, client.id, kycc.id]);
    expect(trail.map((crumb) => crumb.name)).toEqual(["ZZ Shared – Documents", "Clients", "ZZ UX TEST Pte. Ltd", "0a. ZZ Checks"]);
  });

  it("names the library by the library alone when the site cannot be read, and never throws for it", async () => {
    const ws = await makeWorkspace("trail-403");
    workspaces.push(ws.id);
    const role = await makeRole(ws.id, [["companies", "READ"]]);
    const user = await makeUser({ name: "ZZ UX TEST Person" });
    await makeMembership(user.id, ws.id, role.id);
    await makeSharePointConnector(ws.id);
    const { drive, fake } = installFakeDrive();
    fake.on("GET", "/sites/:site", graphErrorReply(403, "accessDenied"));
    fake.on("GET", "/drives/:drive", { json: { name: "Documents" } });
    const clients = drive.addFolder(drive.rootId, "Clients");
    const access = await openSharePointOrRefuse(personCtx(user.id, ws.id, role.id));
    const folder = await getDriveItem(access, clients.id);
    const trail = await loadFolderTrail(access, folder!);
    expect(trail[0]).toEqual({ id: "root", name: "Documents" });
  });
});
