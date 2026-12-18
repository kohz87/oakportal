import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { createCompanyFolder } from "@/server/sharepoint/create-company-folder";
import { findCompanyFolderCandidates } from "@/server/sharepoint/find-company-folder-candidates";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { listPickerFolder } from "@/server/sharepoint/picker/list-picker-folder";
import { loadPickerRoot } from "@/server/sharepoint/picker/load-picker-root";
import { readPickedPdf } from "@/server/sharepoint/picker/read-picked-pdf";
import { verifyCompanyFolder } from "@/server/sharepoint/verify-company-folder";
import { DOWNLOAD_HOST, fakeDriveGet } from "../helpers/fake-drive/fake-drive-get";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

// What a person sees when SharePoint says no, and the picker's add action with several files. The action reads the signed-in user from requireCtx.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { addSharePointDocumentsAction } from "@/app/(staff)/documents/esigning/new/actions/add-sharepoint-documents-action";

const workspaces: string[] = [];
const REFUSED = /Microsoft refused access to the SharePoint site \(403\)/;

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
afterEach(() => {
  expectAllScripted();
  clearTokenCache();
  vi.unstubAllGlobals();
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, link = true) {
  const staff = await makeVaultUser(label, [["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"], ["companies", "READ"], ["companies", "UPDATE"]]);
  workspaces.push(staff.workspaceId);
  mocks.requireCtx.mockResolvedValue(staff.ctx);
  await makeSharePointConnector(staff.workspaceId);
  const installed = installFakeDrive();
  const { drive } = installed;
  const clients = drive.addFolder(drive.rootId, "Clients");
  const mine = drive.addFolder(clients.id, "ZZ Test");
  const pdf = drive.addFile(mine.id, "Deed.pdf", await makePdfBytes(["Made-up deed"]));
  const deep = drive.addFile(drive.addFolder(mine.id, "Old").id, "Old deed.pdf", await makePdfBytes(["Made-up old deed"]));
  const fakePdf = drive.addFile(mine.id, "Fake.pdf", new Uint8Array([1, 2, 3, 4]));
  const foreign = drive.addFile(drive.addFolder(drive.rootId, "ZZ Accounts").id, "Other.pdf", await makePdfBytes(["Not ours"]));
  if (link) await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: mine.id });
  return { staff, ...installed, clients, mine, pdf, deep, fakePdf, foreign };
}

describe("SharePoint refuses: the person gets plain words, not 'Something went wrong'", () => {
  it("when making, linking, checking and searching for a company folder", async () => {
    const made = await setup("pw-folder", false);
    made.fake.on("POST", "/drives/drive-1/items/*", graphErrorReply(403, "accessDenied"));
    await expect(createCompanyFolder(made.staff.ctx, { companyId: made.staff.company.id })).rejects.toThrow(REFUSED);

    made.fake.on("GET", "/drives/drive-1/items/*", graphErrorReply(403, "accessDenied"));
    await expect(createCompanyFolder(made.staff.ctx, { companyId: made.staff.company.id })).rejects.toBeInstanceOf(ConflictError);
    await expect(linkCompanyFolder(made.staff.ctx, { companyId: made.staff.company.id, folderItemId: made.mine.id })).rejects.toThrow(REFUSED);
    await expect(findCompanyFolderCandidates(made.staff.ctx, { companyId: made.staff.company.id })).rejects.toThrow(REFUSED);
  });

  it("when checking a linked folder", async () => {
    const linked = await setup("pw-verify");
    linked.fake.on("GET", "/drives/drive-1/items/*", graphErrorReply(403, "accessDenied"));
    await expect(verifyCompanyFolder(linked.staff.ctx, { companyId: linked.staff.company.id })).rejects.toThrow(REFUSED);
  });

  it("when browsing, and when reading a picked file", async () => {
    const linked = await setup("pw-picker");
    const picker = await loadPickerRoot(linked.staff.ctx, linked.staff.company.id);
    linked.fake.on("GET", "/drives/drive-1/items/*", (request) => (request.path.endsWith("/children") || request.path.endsWith("/content") ? graphErrorReply(403, "accessDenied") : fakeDriveGet(linked.drive, request)));
    await expect(listPickerFolder(linked.staff.ctx, { envelopeId: null, companyId: linked.staff.company.id })).rejects.toThrow(REFUSED);
    await expect(readPickedPdf(picker, linked.pdf.id)).rejects.toThrow(REFUSED);
  });

  it("when a file sits where a folder is needed", async () => {
    const made = await setup("pw-file-folder", false);
    made.drive.addFile(made.clients.id, "Kopi Lane Holdings Pte. Ltd", new Uint8Array([1]));
    await expect(createCompanyFolder(made.staff.ctx, { companyId: made.staff.company.id })).rejects.toThrow(/There is a file named Kopi Lane Holdings Pte. Ltd where a folder is needed/);
  });
});

describe("adding picked SharePoint files to an envelope", () => {
  it("reads and adds one file at a time, keeps the good ones when one fails, and titles the draft from the first", async () => {
    const { staff, pdf, fakePdf, deep } = await setup("pw-add");
    const inner = globalThis.fetch;
    const documentsAtDownload: number[] = [];
    vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input instanceof Request ? input.url : input).startsWith(DOWNLOAD_HOST)) {
        documentsAtDownload.push(await db.esigningEnvelopeDocument.count({ where: { workspaceId: staff.workspaceId } }));
      }
      return inner(input, init);
    });
    const result = await addSharePointDocumentsAction({ envelopeId: null, companyId: staff.company.id, itemIds: [pdf.id, fakePdf.id, deep.id] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.added.map((doc) => doc.name)).toEqual(["Deed.pdf", "Old deed.pdf"]);
    expect(result.failed).toEqual([{ name: "Fake.pdf", error: expect.stringMatching(/Only PDF files can be signed/) }]);
    // Each file was added before the next was downloaded: nothing is held back in memory.
    expect(documentsAtDownload).toEqual([0, 1, 1]);
    expect(await db.esigningEnvelope.findFirstOrThrow({ where: { id: result.envelopeId } })).toMatchObject({ title: "Deed and 2 more", companyId: staff.company.id });
    expect(await db.esigningEnvelopeDocument.count({ where: { envelopeId: result.envelopeId } })).toBe(2);
  });

  it("takes back a draft it just made when no file could be added, and keeps a draft that was there before", async () => {
    const { staff, fakePdf, foreign } = await setup("pw-none");
    const fresh = await addSharePointDocumentsAction({ envelopeId: null, companyId: staff.company.id, itemIds: [fakePdf.id] });
    expect(fresh).toMatchObject({ ok: false, envelopeId: null });
    expect(await db.esigningEnvelope.count({ where: { workspaceId: staff.workspaceId, deletedAt: null } })).toBe(0);

    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Existing", companyId: staff.company.id });
    const existing = await addSharePointDocumentsAction({ envelopeId, companyId: staff.company.id, itemIds: [fakePdf.id] });
    expect(existing).toMatchObject({ ok: false, envelopeId });
    expect(await db.esigningEnvelope.count({ where: { id: envelopeId, deletedAt: null } })).toBe(1);

    const outside = await addSharePointDocumentsAction({ envelopeId: null, companyId: staff.company.id, itemIds: [foreign.id] });
    expect(outside).toMatchObject({ ok: false, envelopeId: null, error: expect.stringMatching(/not available here/) });
  });
});
