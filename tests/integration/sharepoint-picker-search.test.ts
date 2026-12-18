import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { searchPickerFolder } from "@/server/sharepoint/picker/search-picker-folder";
import { DOWNLOAD_HOST } from "../helpers/fake-drive/fake-drive-get";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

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

// A company folder "ZZ Test" with a PDF, a text file and a subfolder "Old"; a sibling "ZZ Test Two" with a PDF; one PDF straight in Clients.
async function setup(label: string) {
  const staff = await makeVaultUser(label, [["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"], ["companies", "READ"], ["companies", "UPDATE"]]);
  workspaces.push(staff.workspaceId);
  await makeSharePointConnector(staff.workspaceId);
  const installed = installFakeDrive();
  const { drive } = installed;
  const clients = drive.addFolder(drive.rootId, "Clients");
  const mine = drive.addFolder(clients.id, "ZZ Test");
  const sibling = drive.addFolder(clients.id, "ZZ Test Two");
  const pdf = drive.addFile(mine.id, "Deed.pdf", await makePdfBytes(["Made-up deed"]));
  drive.addFile(mine.id, "notes.txt", new Uint8Array([1, 2, 3]));
  const sub = drive.addFolder(mine.id, "Old");
  const deep = drive.addFile(sub.id, "Old deed.pdf", await makePdfBytes(["Made-up old deed"]));
  drive.addFile(sibling.id, "Other client.pdf", await makePdfBytes(["Not ours"]));
  drive.addFile(clients.id, "Loose.pdf", await makePdfBytes(["Loose"]));
  await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: mine.id });
  return { staff, ...installed, clients, mine, sub, pdf, deep };
}

describe("searching a company's SharePoint folder", () => {
  it("finds a PDF in a subfolder and says which folder it sits in", async () => {
    const { staff, deep, pdf } = await setup("ps-subfolder");
    const found = await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "deed" });
    expect(found.hits).toEqual([
      { id: pdf.id, name: "Deed.pdf", size: pdf.bytes.byteLength, folderName: null },
      { id: deep.id, name: "Old deed.pdf", size: deep.bytes.byteLength, folderName: "Old" },
    ]);
    expect(found.truncated).toBe(false);
  });

  it("drops matches from the sibling folder and from Clients, which the fake returns without paths", async () => {
    const { staff } = await setup("ps-outside");
    expect((await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "other" })).hits).toEqual([]);
    expect((await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "loose" })).hits).toEqual([]);
  });

  it("drops matches from the parent folder when searching from a subfolder", async () => {
    const { staff, sub, deep } = await setup("ps-from-sub");
    const found = await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, folderItemId: sub.id, query: "deed" });
    expect(found.hits.map((hit) => hit.id)).toEqual([deep.id]);
  });

  it("refuses a folder above the clients folder", async () => {
    const { staff, drive } = await setup("ps-refuse");
    await expect(searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, folderItemId: drive.rootId, query: "deed" })).rejects.toThrow(ConflictError);
  });

  it("answers every match at once, for the browser to page", async () => {
    const { staff, drive, mine } = await setup("ps-pages");
    for (let n = 1; n <= 12; n++) drive.addFile(mine.id, "Minute " + String(n).padStart(2, "0") + ".pdf", new Uint8Array(3));
    const found = await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "minute" });
    expect(found.hits).toHaveLength(12);
  });

  it("drops files that are not PDFs", async () => {
    const { staff } = await setup("ps-not-pdf");
    expect((await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "notes" })).hits).toEqual([]);
  });

  it("searches Clients for an ad hoc envelope", async () => {
    const { staff } = await setup("ps-adhoc");
    const found = await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: null, query: "loose" });
    expect(found.hits).toEqual([expect.objectContaining({ name: "Loose.pdf", folderName: null })]);
  });

  it("sends an apostrophe doubled and percent-encoded to Graph", async () => {
    const { staff, mine, fake } = await setup("ps-apostrophe");
    await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "Lim's deed" });
    const search = fake.requests.find((request) => request.url.includes("/search("));
    expect(search?.url).toContain("/items/" + mine.id + "/search(q='Lim''s%20deed')");
  });

  it("refuses a query of one letter", async () => {
    const { staff } = await setup("ps-short");
    await expect(searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "a" })).rejects.toThrow(ValidationError);
  });

  it("refuses a person without esigning update", async () => {
    const reader = await makeVaultUser("ps-no-update", [["esigning", "READ"]]);
    workspaces.push(reader.workspaceId);
    await expect(searchPickerFolder(reader.ctx, { envelopeId: null, companyId: reader.company.id, query: "deed" })).rejects.toThrow(PermissionError);
  });

  it("never sends a request to the download host", async () => {
    const { staff, fake } = await setup("ps-no-download");
    await searchPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, query: "deed" });
    expect(fake.requests.some((request) => request.url.startsWith(DOWNLOAD_HOST))).toBe(false);
  });
});
