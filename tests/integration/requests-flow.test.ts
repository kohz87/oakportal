import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { getRequestLink } from "@/server/requests/get-request-link";
import { loadPublicRequest } from "@/server/requests/public/load-public-request";
import { runClientUpload } from "@/server/requests/public/run-client-upload";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-requests-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

const GRANTS: ["vault", "READ" | "CREATE" | "UPDATE"][] = [
  ["vault", "READ"],
  ["vault", "CREATE"],
  ["vault", "UPDATE"],
];

// A workspace, a company with one contact who has an email, and a sent request with two items.
async function sentRequest(label: string) {
  const staff = await makeVaultUser(label, GRANTS);
  const contact = await db.contact.create({
    data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
  });
  await db.companyContact.create({
    data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" },
  });
  await db.contactDetail.create({
    data: {
      workspaceId: staff.workspaceId,
      contactId: contact.id,
      detailType: "EMAIL",
      value: "mei.ling@kopilane.example",
      isPrimary: true,
    },
  });
  const created = await createDocumentRequest(staff.ctx, {
    companyId: staff.company.id,
    message: "Please send these for the year-end review.",
    dueDate: null,
    reminderIntervalDays: 3,
    recipientContactIds: [contact.id],
    items: ["Bank statement", "Sales ledger"],
  });
  const sent = await sendDocumentRequest(staff.ctx, created.id);
  const link = await getRequestLink(staff.ctx, created.id);
  const token = decodeURIComponent(link.slice(link.lastIndexOf("/r/") + 3));
  const items = await db.documentRequestItem.findMany({ where: { requestId: created.id }, orderBy: { displayOrder: "asc" } });
  return { staff, requestId: created.id, sent, link, token, items };
}

function uploadForm(itemId: string, fileName = "Statement.png") {
  const form = new FormData();
  form.set("itemId", itemId);
  form.set("uploaderName", "Mei Ling Tan");
  form.set("file", new File([new Uint8Array(makePngBytes(40, 40))], fileName, { type: "image/png" }));
  return form;
}

describe("document requests, from draft to resolved", () => {
  it("sends the link by mail, takes public uploads, and resolves the request", async () => {
    const r = await sentRequest("req-flow");
    expect(r.sent.sent).toBe(1);
    expect(r.link.startsWith("https://docs.example.test/r/")).toBe(true);
    const mail = await db.outboxEmail.findMany({ where: { workspaceId: r.staff.workspaceId } });
    expect(mail).toHaveLength(1);
    expect(mail[0]?.to).toEqual(["mei.ling@kopilane.example"]);
    expect(mail[0]?.textBody).toContain(r.link);

    const first = await runClientUpload(r.token, uploadForm(r.items[0]!.id));
    expect(first).toBe("/r/" + encodeURIComponent(r.token) + "?msg=uploaded");
    const afterFirst = await db.documentRequestItem.findFirstOrThrow({ where: { id: r.items[0]!.id } });
    expect(afterFirst.status).toBe("RECEIVED");
    expect(afterFirst.fulfilledDocumentId).not.toBeNull();
    expect(afterFirst.fulfilledByName).toBe("Mei Ling Tan");
    expect((await db.clientRequest.findFirstOrThrow({ where: { id: r.requestId } })).status).toBe("REQUEST_IN_PROGRESS");

    await runClientUpload(r.token, uploadForm(r.items[1]!.id, "Ledger.png"));
    const done = await db.clientRequest.findFirstOrThrow({ where: { id: r.requestId } });
    expect(done.status).toBe("REQUEST_RESOLVED");
    expect(done.resolvedAt).not.toBeNull();
    const view = await loadPublicRequest(makeClientLinkCtx(r.staff.workspaceId, "Client link", r.requestId));
    expect(view.state).toBe("done");

    await deleteTestWorkspace(db, r.staff.workspaceId);
    expect(await db.workspace.findUnique({ where: { id: r.staff.workspaceId } })).toBeNull();
  });

  it("refuses uploads once the link has expired", async () => {
    const r = await sentRequest("req-expired");
    await db.clientRequest.update({ where: { id: r.requestId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const view = await loadPublicRequest(makeClientLinkCtx(r.staff.workspaceId, "Client link", r.requestId));
    expect(view.state).toBe("expired");
    const result = await runClientUpload(r.token, uploadForm(r.items[0]!.id));
    expect(result.endsWith("?msg=closed")).toBe(true);
    expect(await db.document.count({ where: { workspaceId: r.staff.workspaceId } })).toBe(0);
    await deleteTestWorkspace(db, r.staff.workspaceId);
  });

  it("keeps one live document when two uploads race for one item, and bins the loser", async () => {
    const r = await sentRequest("req-race");
    const itemId = r.items[0]!.id;
    await Promise.all([runClientUpload(r.token, uploadForm(itemId)), runClientUpload(r.token, uploadForm(itemId, "Again.png"))]);
    const live = await db.document.count({ where: { workspaceId: r.staff.workspaceId, deletedAt: null } });
    expect(live).toBe(1);
    const item = await db.documentRequestItem.findFirstOrThrow({ where: { id: itemId } });
    expect(item.fulfilledDocumentId).not.toBeNull();
    await deleteTestWorkspace(db, r.staff.workspaceId);
  });

  it("gives an unknown token the plain page", async () => {
    expect(await runClientUpload("x".repeat(40), new FormData())).toBe("/r/" + "x".repeat(40));
  });
});
