import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { cancelRequest } from "@/server/requests/cancel-request";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { cancelDocumentRequestAction } from "@/app/(staff)/companies/[id]/actions/cancel-document-request-action";

const GRANTS: ["vault", "READ" | "CREATE" | "UPDATE"][] = [
  ["vault", "READ"],
  ["vault", "CREATE"],
  ["vault", "UPDATE"],
];

let workspaceId: string;
let staff: Ctx;
let companyId: string;
let readOnly: Ctx;

// A made-up company with one open request (not yet sent) that the caller can open or cancel.
async function openRequest(label: string): Promise<string> {
  const contact = await db.contact.create({
    data: { workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
  });
  await db.companyContact.create({
    data: { workspaceId, companyId, contactId: contact.id, relationship: "Director" },
  });
  await db.contactDetail.create({
    data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
  });
  const created = await createDocumentRequest(staff, {
    companyId,
    message: "Please send this for " + label + ".",
    dueDate: null,
    reminderIntervalDays: 3,
    recipientContactIds: [contact.id],
    items: ["Bank statement"],
  });
  return created.id;
}

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeVaultUser("cancel-request", GRANTS);
  workspaceId = ws.workspaceId;
  companyId = ws.company.id;
  staff = ws.ctx;
  // A person who can see and create requests but may not change them.
  const role = await makeRole(workspaceId, [["vault", "READ"], ["vault", "CREATE"]]);
  const user = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(user.id, workspaceId, role.id);
  readOnly = personCtx(user.id, workspaceId, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
});

describe("cancelRequest", () => {
  it("refuses a caller without vault:update and leaves the request open", async () => {
    const requestId = await openRequest("refused");
    await expect(cancelRequest(readOnly, requestId)).rejects.toBeInstanceOf(PermissionError);
    const row = await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(row.status).not.toBe("REQUEST_CANCELLED");
    expect(row.cancelledAt).toBeNull();
  });

  it("refuses an agent caller even with the grant", async () => {
    const requestId = await openRequest("agent");
    const agent: Ctx = { ...staff, actor: "agent", channel: "mcp" };
    await expect(cancelRequest(agent, requestId)).rejects.toBeInstanceOf(PermissionError);
  });

  it("cancels the request, stops its reminders and audits it", async () => {
    const requestId = await openRequest("happy");
    expect(await cancelRequest(staff, requestId)).toEqual({ id: requestId });
    const row = await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(row.status).toBe("REQUEST_CANCELLED");
    expect(row.cancelledAt).not.toBeNull();
    expect(row.nextReminderAt).toBeNull();
    const audit = await db.auditLog.findFirst({
      where: { workspaceId, action: "DOCUMENT_REQUEST_CANCELLED", resourceId: requestId },
    });
    expect(audit).not.toBeNull();
  });

  it("refuses to cancel a request that is already cancelled", async () => {
    const requestId = await openRequest("twice");
    await cancelRequest(staff, requestId);
    await expect(cancelRequest(staff, requestId)).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses to cancel a request that is already resolved", async () => {
    const requestId = await openRequest("resolved");
    await db.clientRequest.update({ where: { id: requestId }, data: { status: "REQUEST_RESOLVED", resolvedAt: new Date() } });
    await expect(cancelRequest(staff, requestId)).rejects.toBeInstanceOf(ConflictError);
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).status).toBe("REQUEST_RESOLVED");
  });

  it("answers not found for an id that is not in this workspace", async () => {
    const other = await makeVaultUser("cancel-other", GRANTS);
    try {
      const foreignId = await openRequest("foreign-target");
      await expect(cancelRequest(other.ctx, foreignId)).rejects.toBeInstanceOf(NotFoundError);
      expect((await db.clientRequest.findUniqueOrThrow({ where: { id: foreignId } })).status).not.toBe("REQUEST_CANCELLED");
    } finally {
      await deleteTestWorkspace(db, other.workspaceId);
    }
  });
});

describe("cancelDocumentRequestAction", () => {
  it("returns a permission form error for a caller without vault:update", async () => {
    const requestId = await openRequest("action-refused");
    mocks.requireCtx.mockResolvedValueOnce(readOnly);
    const result = await cancelDocumentRequestAction(null, form({ companyId, requestId }));
    expect(result.ok).toBe(false);
    expect(result.ok ? "" : result.error).toContain("permission");
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).status).not.toBe("REQUEST_CANCELLED");
  });

  it("cancels the request and reports ok for a caller with the grant", async () => {
    const requestId = await openRequest("action-happy");
    mocks.requireCtx.mockResolvedValueOnce(staff);
    expect(await cancelDocumentRequestAction(null, form({ companyId, requestId }))).toEqual({ ok: true });
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).status).toBe("REQUEST_CANCELLED");
  });
});
