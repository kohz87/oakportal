import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { DOWNLOAD_HOST } from "../helpers/fake-drive/fake-drive-get";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));

import { GET } from "@/app/(staff)/documents/esigning/new/sharepoint-file/route";
import { sharePointFileUrl } from "@/app/(staff)/documents/esigning/new/_lib/sharepoint-file-url";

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

// The preview route answers one PDF inside the company's folder, and refuses the rest with no download.
const FULL = [["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"], ["companies", "READ"], ["companies", "UPDATE"]] as [string, "READ" | "CREATE" | "UPDATE"][];

async function setup(label: string) {
  const staff = await makeVaultUser(label, FULL);
  workspaces.push(staff.workspaceId);
  await makeSharePointConnector(staff.workspaceId);
  const installed = installFakeDrive();
  const { drive, fake } = installed;
  const clients = drive.addFolder(drive.rootId, "Clients");
  const mine = drive.addFolder(clients.id, "ZZ Test");
  const sibling = drive.addFolder(clients.id, "ZZ Test Two");
  const pdf = drive.addFile(mine.id, "Deed.pdf", await makePdfBytes(["Made-up deed"]));
  drive.addFile(sibling.id, "Other client.pdf", await makePdfBytes(["Not ours"]));
  const outside = drive.addFile(drive.addFolder(drive.rootId, "ZZ Accounts").id, "Ledger.pdf", await makePdfBytes(["Not a client file"]));
  const notPdf = drive.addFile(mine.id, "fake.pdf", new Uint8Array([1, 2, 3, 4]));
  await linkCompanyFolder(staff.ctx, { companyId: staff.company.id, folderItemId: mine.id });
  mocks.requireCtx.mockResolvedValue(staff.ctx);
  return { staff, fake, pdf, outside, notPdf };
}

function request(input: { companyId: string | null; itemId: string }): Request {
  return new Request("http://localhost" + sharePointFileUrl({ envelopeId: null, companyId: input.companyId, itemId: input.itemId }));
}

describe("SharePoint preview route", () => {
  it("answers a PDF inside the folder inline, with its exact bytes", async () => {
    const { staff, pdf } = await setup("pv-ok");
    const response = await GET(request({ companyId: staff.company.id, itemId: pdf.id }));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toMatch(/^inline/);
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([...pdf.bytes]);
  });

  it("refuses an item outside the clients folder and never downloads it", async () => {
    const { staff, fake, outside } = await setup("pv-outside");
    const response = await GET(request({ companyId: staff.company.id, itemId: outside.id }));
    expect(response.status).toBe(409);
    expect(fake.requests.some((recorded) => recorded.url.startsWith(DOWNLOAD_HOST))).toBe(false);
  });

  it("refuses a .pdf whose bytes are not a PDF", async () => {
    const { staff, notPdf } = await setup("pv-not-pdf");
    const response = await GET(request({ companyId: staff.company.id, itemId: notPdf.id }));
    expect(response.status).not.toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
  });

  it("answers 403 without esigning update", async () => {
    const reader = await makeVaultUser("pv-no-update", [["esigning", "READ"], ["companies", "READ"]]);
    workspaces.push(reader.workspaceId);
    mocks.requireCtx.mockResolvedValue(reader.ctx);
    const response = await GET(request({ companyId: reader.company.id, itemId: "item-1" }));
    expect(response.status).toBe(403);
  });
});
