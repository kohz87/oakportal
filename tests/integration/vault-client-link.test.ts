import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError } from "@/lib/errors";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-vault-link-"));
  process.env.STORAGE_PATH = storageDir;
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

// A client request with one open item, made by a staff user. The request id is what a client link carries.
async function openRequest(workspaceId: string, companyId: string, userId: string) {
  const request = await db.clientRequest.create({
    data: {
      workspaceId,
      companyId,
      title: "Year-end documents",
      publicTokenHash: "hash-" + Math.random().toString(36).slice(2),
      createdById: userId,
    },
  });
  const item = await db.documentRequestItem.create({
    data: { workspaceId, requestId: request.id, displayOrder: 1, title: "Bank statement" },
  });
  return { request, item };
}

function clientCtx(workspaceId: string, linkId: string): Ctx {
  return { userId: null, workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "Harbourline client", linkId };
}

describe("uploads through a client request link", () => {
  it("files the upload to the request's company and carries no staff user, leaving the item to the request service", async () => {
    const staff = await makeVaultUser("vault-client", []);
    const { request, item } = await openRequest(staff.workspaceId, staff.company.id, staff.userId);
    const result = await uploadVaultDocument(clientCtx(staff.workspaceId, request.id), {
      file: { name: "Statement.png", type: "image/png", bytes: makePngBytes(40, 40) },
      companyId: null,
      source: "CLIENT_REQUEST",
      requestItemId: item.id,
    });
    const doc = await db.document.findFirstOrThrow({ where: { id: result.documentId } });
    expect(doc.companyId).toBe(staff.company.id);
    expect(doc.uploadedById).toBeNull();
    expect(doc.uploadedByName).toBe("Harbourline client");
    const after = await db.documentRequestItem.findFirstOrThrow({ where: { id: item.id } });
    expect(after.status).toBe("WAITING");
    expect(after.fulfilledDocumentId).toBeNull();
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: doc.id } });
    expect(processing.uploadSource).toBe("CLIENT_PORTAL");
  });

  it("refuses a client upload that is not tied to a request item", async () => {
    const staff = await makeVaultUser("vault-client-denied", []);
    await expect(
      uploadVaultDocument(clientCtx(staff.workspaceId, "any"), {
        file: { name: "a.png", type: "image/png", bytes: makePngBytes(10, 10) },
        source: "STAFF",
      }),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses an item that belongs to another request", async () => {
    const staff = await makeVaultUser("vault-client-other", []);
    const mine = await openRequest(staff.workspaceId, staff.company.id, staff.userId);
    const theirs = await openRequest(staff.workspaceId, staff.company.id, staff.userId);
    await expect(
      uploadVaultDocument(clientCtx(staff.workspaceId, mine.request.id), {
        file: { name: "Statement.png", type: "image/png", bytes: makePngBytes(40, 40) },
        source: "CLIENT_REQUEST",
        requestItemId: theirs.item.id,
      }),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses uploads to a cancelled request", async () => {
    const staff = await makeVaultUser("vault-client-cancelled", []);
    const { request, item } = await openRequest(staff.workspaceId, staff.company.id, staff.userId);
    await db.clientRequest.update({ where: { id: request.id }, data: { status: "REQUEST_CANCELLED" } });
    await expect(
      uploadVaultDocument(clientCtx(staff.workspaceId, request.id), {
        file: { name: "Statement.png", type: "image/png", bytes: makePngBytes(40, 40) },
        source: "CLIENT_REQUEST",
        requestItemId: item.id,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses agent writes", async () => {
    const staff = await makeVaultUser("vault-agent", [["vault", "CREATE"]]);
    const agent: Ctx = { ...staff.ctx, actor: "agent", channel: "score" };
    await expect(
      uploadVaultDocument(agent, { file: { name: "a.png", type: "image/png", bytes: makePngBytes(10, 10) }, source: "STAFF" }),
    ).rejects.toBeInstanceOf(PermissionError);
  });
});
