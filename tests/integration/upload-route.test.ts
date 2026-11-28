import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { getRequestLink } from "@/server/requests/get-request-link";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { POST } from "@/app/(public)/r/[token]/upload/route";

let storageDir: string;
let workspaceId: string;
let token: string;
let requestId: string;
let itemId: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-upload-route-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
  const staff = await makeVaultUser("upload-route", [
    ["vault", "READ"],
    ["vault", "CREATE"],
    ["vault", "UPDATE"],
  ]);
  workspaceId = staff.workspaceId;
  const contact = await db.contact.create({
    data: { workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
  });
  await db.companyContact.create({
    data: { workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" },
  });
  await db.contactDetail.create({
    data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
  });
  const created = await createDocumentRequest(staff.ctx, {
    companyId: staff.company.id,
    message: "Please send the bank statement.",
    dueDate: null,
    reminderIntervalDays: 3,
    recipientContactIds: [contact.id],
    items: ["Bank statement"],
  });
  requestId = created.id;
  await sendDocumentRequest(staff.ctx, created.id);
  const link = await getRequestLink(staff.ctx, created.id);
  token = decodeURIComponent(link.slice(link.lastIndexOf("/r/") + 3));
  itemId = (await db.documentRequestItem.findFirstOrThrow({ where: { requestId } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
});

// Builds the multipart post a request page sends, with the Content-Length the route requires.
async function postUpload(
  fields: { itemId?: string; uploaderName?: string; withFile?: boolean },
  options: { token?: string; headers?: Record<string, string>; omitLength?: boolean } = {},
): Promise<Response> {
  const form = new FormData();
  if (fields.itemId !== undefined) form.set("itemId", fields.itemId);
  if (fields.uploaderName !== undefined) form.set("uploaderName", fields.uploaderName);
  if (fields.withFile !== false) {
    form.set("file", new File([new Uint8Array(makePngBytes(40, 40))], "Statement.png", { type: "image/png" }));
  }
  const encoded = new Response(form);
  const contentType = encoded.headers.get("content-type") ?? "";
  const body = new Uint8Array(await encoded.arrayBuffer());
  const headers: Record<string, string> = { "content-type": contentType };
  if (!options.omitLength) headers["content-length"] = String(body.byteLength);
  Object.assign(headers, options.headers ?? {});
  const pageToken = options.token ?? token;
  const request = new Request("http://localhost/r/" + encodeURIComponent(pageToken) + "/upload", {
    method: "POST",
    headers,
    body,
  });
  return POST(request, { params: Promise.resolve({ token: pageToken }) });
}

describe("POST /r/[token]/upload", () => {
  it("answers 403 to a server action call and reads nothing", async () => {
    const res = await postUpload(
      { itemId, uploaderName: "Mei Ling Tan" },
      { headers: { "next-action": "abc123" } },
    );
    expect(res.status).toBe(403);
    expect((await db.documentRequestItem.findUniqueOrThrow({ where: { id: itemId } })).status).not.toBe("RECEIVED");
  });

  it("answers 411 when the Content-Length header is missing", async () => {
    const res = await postUpload({ itemId, uploaderName: "Mei Ling Tan" }, { omitLength: true });
    expect(res.status).toBe(411);
    expect((await db.documentRequestItem.findUniqueOrThrow({ where: { id: itemId } })).status).not.toBe("RECEIVED");
  });

  it("answers 413 when the declared length is over the limit, before reading the body", async () => {
    const res = await postUpload({ itemId, uploaderName: "Mei Ling Tan" }, { headers: { "content-length": "999999999" } });
    expect(res.status).toBe(413);
  });

  it("sends an unknown link back to its page with no notice and stores nothing", async () => {
    const res = await postUpload({ itemId, uploaderName: "Mei Ling Tan" }, { token: "not-a-real-token" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/r/not-a-real-token");
    expect(await db.documentRequestItem.count({ where: { requestId, status: "RECEIVED" } })).toBe(0);
  });

  it("refuses a post with no uploader name and marks nothing received", async () => {
    const res = await postUpload({ itemId, uploaderName: "" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("?msg=");
    expect(res.headers.get("location")).not.toContain("msg=uploaded");
    expect((await db.documentRequestItem.findUniqueOrThrow({ where: { id: itemId } })).status).not.toBe("RECEIVED");
  });

  it("accepts a valid upload: 303 back to the page with msg=uploaded, and the item is received", async () => {
    const res = await postUpload({ itemId, uploaderName: "Mei Ling Tan" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/r/" + encodeURIComponent(token) + "?msg=uploaded");
    const item = await db.documentRequestItem.findUniqueOrThrow({ where: { id: itemId } });
    expect(item.status).toBe("RECEIVED");
    expect(item.fulfilledByName).toBe("Mei Ling Tan");
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).workspaceId).toBe(workspaceId);
  });
});
