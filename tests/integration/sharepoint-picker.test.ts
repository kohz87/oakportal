import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { readSourceDocument } from "@/server/esigning/public/read-source-document";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { listPickerFolder } from "@/server/sharepoint/picker/list-picker-folder";
import { listSharePointFolderAction } from "@/app/(staff)/documents/esigning/new/actions/list-sharepoint-folder-action";
import { FolderNotLinkedError } from "@/server/sharepoint/picker/folder-not-linked-error";
import { loadPickerRoot } from "@/server/sharepoint/picker/load-picker-root";
import { readPickedPdf } from "@/server/sharepoint/picker/read-picked-pdf";
import { DOWNLOAD_HOST } from "../helpers/fake-drive/fake-drive-get";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));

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

// A company folder "ZZ Test" with a PDF, a text file and a subfolder; a sibling "ZZ Test Two" with a PDF; one PDF straight in Clients.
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
  const foreign = drive.addFile(sibling.id, "Other client.pdf", await makePdfBytes(["Not ours"]));
  const loose = drive.addFile(clients.id, "Loose.pdf", await makePdfBytes(["Loose"]));
  await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: mine.id });
  return { staff, ...installed, clients, mine, sub, pdf, deep, foreign, loose };
}

describe("browsing", () => {
  it("starts at the company's linked folder and shows folders and PDFs only", async () => {
    const { staff, mine, sub } = await setup("pk-list");
    const top = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id });
    expect(top.folder).toMatchObject({ id: mine.id });
    // The library and the folders above the clients folder are text; from the clients folder down each part can be opened.
    expect(top.trail.map((crumb) => [crumb.name, crumb.plain])).toEqual([["ZZ Shared – Documents", true], ["Clients", false], ["ZZ Test", false]]);
    expect(top.entries.map((entry) => [entry.kind, entry.name])).toEqual([["folder", "Old"], ["pdf", "Deed.pdf"]]);
    const inside = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, folderItemId: sub.id });
    expect(inside.trail.map((crumb) => crumb.name)).toEqual(["ZZ Shared – Documents", "Clients", "ZZ Test", "Old"]);
    expect(inside.entries.map((entry) => entry.name)).toEqual(["Old deed.pdf"]);
  });

  it("starts at Clients for an envelope with no company", async () => {
    const { staff, clients } = await setup("pk-adhoc");
    const top = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: null });
    expect(top.folder.id).toBe(clients.id);
    expect(top.entries.map((entry) => entry.name)).toEqual(["ZZ Test", "ZZ Test Two", "Loose.pdf"]);
  });

  it("with no company lists everything in Clients, following Graph's next pages, and never anything above it", async () => {
    const { staff, drive, clients } = await setup("pk-all");
    for (let n = 1; n <= 450; n++) drive.addFolder(clients.id, "ZZ Client " + String(n).padStart(3, "0"));
    drive.addFolder(drive.rootId, "ZZ Accounts");
    const first = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: null });
    // 3 from setup and 450 more: 453 items, more than the 200 Graph sends in one page.
    expect([first.total, first.truncated, first.entries.length]).toEqual([453, false, 10]);
    const names: string[] = [];
    for (let page = 1; page <= 46; page++) names.push(...(await listPickerFolder(staff.ctx, { envelopeId: null, companyId: null, page, withTrail: false })).entries.map((entry) => entry.name));
    expect(names).toHaveLength(453);
    expect(names).toContain("ZZ Client 450");
    expect(names).toContain("Loose.pdf");
    expect(names).not.toContain("ZZ Accounts");
  }, 60_000);

  it("says when Clients holds more than the 5,000 items that are read", async () => {
    const { staff, drive, clients } = await setup("pk-cap");
    for (let n = 1; n <= 5100; n++) drive.addFolder(clients.id, "ZZ Client " + n);
    const top = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: null });
    expect([top.total, top.truncated]).toEqual([5000, true]);
  }, 120_000);

  it("lets a company's envelope browse up to the clients folder, and no higher", async () => {
    const { staff, drive, clients } = await setup("pk-up");
    const sibling = drive.find(clients.id, "ZZ Test Two")!;
    const elsewhere = drive.addFolder(drive.rootId, "ZZ Accounts");
    for (const id of [clients.id, sibling.id]) {
      expect((await listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, folderItemId: id })).folder.id).toBe(id);
    }
    for (const id of [elsewhere.id, drive.rootId, "no-such-item"]) {
      await expect(listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, folderItemId: id })).rejects.toBeInstanceOf(ConflictError);
    }
  });

  it("keeps a linked folder from outside the clients folder as its own top", async () => {
    const { staff, drive, clients, pdf } = await setup("pk-legacy");
    const elsewhere = drive.addFolder(drive.rootId, "ZZ Old Area");
    const legacy = drive.addFolder(elsewhere.id, "ZZ Test");
    await db.companySharePointFolder.updateMany({ where: { companyId: staff.company.id }, data: { folderItemId: legacy.id } });
    const top = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id });
    expect(top.folder.id).toBe(legacy.id);
    expect(top.trail.map((crumb) => crumb.plain)).toEqual([true, true, false]);
    for (const id of [elsewhere.id, clients.id]) {
      await expect(listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, folderItemId: id })).rejects.toBeInstanceOf(ConflictError);
    }
    const picker = await loadPickerRoot(staff.ctx, staff.company.id);
    await expect(readPickedPdf(picker, pdf.id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("reads the path and the library's name only when asked, not for another page", async () => {
    const { staff, sub, fake } = await setup("pk-quick");
    const before = fake.requests.length;
    const page = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, folderItemId: sub.id, page: 2, withTrail: false });
    expect(page.trail).toEqual([]);
    const asked = fake.requests.slice(before).map((request) => request.url);
    expect(asked.filter((url) => /\$select=(displayName|name)$/.test(url))).toEqual([]);
  });

  it("lists a long folder ten at a time", async () => {
    const { staff, drive, mine } = await setup("pk-pages");
    for (let n = 1; n <= 22; n++) drive.addFile(mine.id, "Paper " + String(n).padStart(2, "0") + ".pdf", new Uint8Array(3));
    const first = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id });
    expect([first.entries.length, first.total, first.page, first.pageSize]).toEqual([10, 24, 1, 10]);
    const last = await listPickerFolder(staff.ctx, { envelopeId: null, companyId: staff.company.id, page: 3 });
    expect(last.entries.map((entry) => entry.name)).toEqual(["Paper 19.pdf", "Paper 20.pdf", "Paper 21.pdf", "Paper 22.pdf"]);
  });

  it("takes the company from the saved envelope, not from what the browser says", async () => {
    const { staff, drive, clients, mine } = await setup("pk-envelope");
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900004D", name: "ZZ Two Pte. Ltd." } });
    const theirs = drive.addFolder(clients.id, "ZZ Two");
    await linkCompanyFolder(staff.ctx, { companyId: other.id, folderItemId: theirs.id });
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Mine", companyId: staff.company.id });
    const listed = await listPickerFolder(staff.ctx, { envelopeId, companyId: other.id });
    expect(listed.folder.id).toBe(mine.id);
    await expect(listPickerFolder(staff.ctx, { envelopeId: "no-such-envelope", companyId: null })).rejects.toThrow(/Envelope not found/);
    await expect(listPickerFolder(staff.ctx, { envelopeId: null, companyId: "no-such-company" })).rejects.toThrow(/Company not found/);
  });

  it("sends a company with no linked folder to link one first", async () => {
    const { staff } = await setup("pk-unlinked");
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201900003C", name: "ZZ Unlinked Pte. Ltd." } });
    await expect(loadPickerRoot(staff.ctx, other.id)).rejects.toThrow(/no SharePoint folder linked/);
    await expect(loadPickerRoot(staff.ctx, other.id)).rejects.toBeInstanceOf(FolderNotLinkedError);
    // The picker's action answers with no listing, so the tab shows a notice with "Link a folder" instead of an error.
    mocks.ctx = staff.ctx;
    expect(await listSharePointFolderAction(null, other.id)).toEqual({ ok: true, listing: null });
  });
});

describe("copying a file into the envelope", () => {
  it("reads a file inside the clients folder, and refuses one outside it, a non-PDF, and an oversize file before downloading", async () => {
    const { staff, drive, mine, pdf, deep, foreign, loose, fake } = await setup("pk-read");
    const picker = await loadPickerRoot(staff.ctx, staff.company.id);
    expect((await readPickedPdf(picker, pdf.id)).name).toBe("Deed.pdf");
    expect((await readPickedPdf(picker, deep.id)).itemId).toBe(deep.id);
    for (const id of [foreign.id, loose.id]) expect((await readPickedPdf(picker, id)).itemId).toBe(id);
    const outside = drive.addFile(drive.addFolder(drive.rootId, "ZZ Accounts").id, "Ledger.pdf", await makePdfBytes(["Not a client file"]));
    for (const id of [outside.id]) await expect(readPickedPdf(picker, id)).rejects.toBeInstanceOf(ConflictError);
    const text = drive.find(mine.id, "notes.txt")!;
    await expect(readPickedPdf(picker, text.id)).rejects.toBeInstanceOf(ConflictError);
    const huge = drive.addFile(mine.id, "Huge.pdf", new Uint8Array(26 * 1024 * 1024));
    const before = fake.requests.filter((request) => request.url.startsWith(DOWNLOAD_HOST)).length;
    await expect(readPickedPdf(picker, huge.id)).rejects.toThrow(/larger than 25 MB/);
    expect(fake.requests.filter((request) => request.url.startsWith(DOWNLOAD_HOST)).length).toBe(before);
  });

  it("adds the file as a SHAREPOINT document with a stored copy and its origin, once, and signing reads the copy", async () => {
    const { staff, pdf, drive } = await setup("pk-add");
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "From SharePoint", companyId: staff.company.id });
    const picker = await loadPickerRoot(staff.ctx, staff.company.id);
    const picked = await readPickedPdf(picker, pdf.id);
    const source = { kind: "SHAREPOINT" as const, driveId: picked.driveId, itemId: picked.itemId, file: { name: picked.name, bytes: picked.bytes } };
    const added = await addEnvelopeDocument(staff.ctx, { envelopeId, source });
    const row = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { id: added.envelopeDocumentId } });
    expect(row).toMatchObject({ sourceKind: "SHAREPOINT", sharePointDriveId: "drive-1", sharePointItemId: pdf.id, fileName: "Deed.pdf", pageCount: 1 });
    expect(row.storedFileId).not.toBeNull();
    expect([...(await readSourceDocument(staff.ctx, row))]).toEqual([...pdf.bytes]);
    await expect(addEnvelopeDocument(staff.ctx, { envelopeId, source })).rejects.toThrow(/already in the envelope/);
    // The copy is a stored file: deleting the SharePoint original later changes nothing.
    drive.items.delete(pdf.id);
    expect((await readSourceDocument(staff.ctx, row)).byteLength).toBeGreaterThan(0);
  });

  it("refuses bytes that are not a PDF even when the name says PDF", async () => {
    const { staff } = await setup("pk-notpdf");
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Fake pdf", companyId: staff.company.id });
    await expect(
      addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "SHAREPOINT", driveId: "drive-1", itemId: "x", file: { name: "Fake.pdf", bytes: new Uint8Array([1, 2, 3, 4]) } } }),
    ).rejects.toThrow(/Only PDF files can be signed/);
  });
});
