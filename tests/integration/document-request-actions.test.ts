import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createDocumentRequestAction } from "@/app/(staff)/companies/[id]/actions/create-document-request-action";
import { sendDocumentRequestAction } from "@/app/(staff)/companies/[id]/actions/send-document-request-action";

// Staff actions that send document requests to clients. "staff" may create and send; "reader" may only look.
let workspaceId: string;
let companyId: string;
let contactId: string;
let staff: Ctx;
let reader: Ctx;

function form(fields: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(key, item);
  }
  return data;
}

// A draft request (not sent) for the company, to be sent by the send action.
async function draftRequest(label: string): Promise<string> {
  const created = await createDocumentRequest(staff, {
    companyId,
    message: "Please send this for " + label + ".",
    dueDate: null,
    reminderIntervalDays: 3,
    recipientContactIds: [contactId],
    items: ["Bank statement"],
  });
  return created.id;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
  const ws = await makeVaultUser("doc-request-actions", [
    ["vault", "READ"],
    ["vault", "CREATE"],
    ["vault", "UPDATE"],
  ]);
  workspaceId = ws.workspaceId;
  companyId = ws.company.id;
  staff = ws.ctx;
  const contact = await db.contact.create({
    data: { workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
  });
  contactId = contact.id;
  await db.companyContact.create({ data: { workspaceId, companyId, contactId, relationship: "Director" } });
  await db.contactDetail.create({
    data: { workspaceId, contactId, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
  });
  const role = await makeRole(workspaceId, [["vault", "READ"]]);
  const user = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(user.id, workspaceId, role.id);
  reader = personCtx(user.id, workspaceId, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
});

describe("createDocumentRequestAction", () => {
  it("refuses a caller without vault:create and creates no request", async () => {
    const before = await db.clientRequest.count({ where: { workspaceId, companyId } });
    mocks.requireCtx.mockResolvedValueOnce(reader);
    const result = await createDocumentRequestAction(null, form({ companyId, message: "Hello", contactId, item: "Bank statement" }));
    expect(result.ok).toBe(false);
    expect(result.ok ? "" : result.error).toContain("permission");
    expect(await db.clientRequest.count({ where: { workspaceId, companyId } })).toBe(before);
  });

  it("creates and sends the request, mails the recipient, and reports ok", async () => {
    const mailBefore = await db.outboxEmail.count({ where: { workspaceId } });
    mocks.requireCtx.mockResolvedValueOnce(staff);
    const result = await createDocumentRequestAction(
      null,
      form({ companyId, message: "Year-end pack", dueDate: "", reminderIntervalDays: "7", contactId, item: ["Bank statement"], otherItem: "Sales ledger" }),
    );
    expect(result).toEqual({ ok: true });
    const request = await db.clientRequest.findFirstOrThrow({
      where: { workspaceId, companyId, message: "Year-end pack" },
      include: { items: true },
    });
    expect(request.sentAt).not.toBeNull();
    expect(request.reminderIntervalDays).toBe(7);
    expect(request.items.map((item) => item.title).sort()).toEqual(["Bank statement", "Sales ledger"]);
    expect(await db.outboxEmail.count({ where: { workspaceId } })).toBe(mailBefore + 1);
  });
});

describe("sendDocumentRequestAction", () => {
  it("refuses a caller without vault:update and sends nothing", async () => {
    const requestId = await draftRequest("refused-send");
    const mailBefore = await db.outboxEmail.count({ where: { workspaceId } });
    mocks.requireCtx.mockResolvedValueOnce(reader);
    const result = await sendDocumentRequestAction(null, form({ companyId, requestId }));
    expect(result.ok).toBe(false);
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).sentAt).toBeNull();
    expect(await db.outboxEmail.count({ where: { workspaceId } })).toBe(mailBefore);
  });

  it("sends the draft request and reports ok", async () => {
    const requestId = await draftRequest("happy-send");
    mocks.requireCtx.mockResolvedValueOnce(staff);
    expect(await sendDocumentRequestAction(null, form({ companyId, requestId }))).toEqual({ ok: true });
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).sentAt).not.toBeNull();
  });

  it("reports a form error when the request has already been sent", async () => {
    const requestId = await draftRequest("twice-send");
    mocks.requireCtx.mockResolvedValue(staff);
    expect((await sendDocumentRequestAction(null, form({ companyId, requestId }))).ok).toBe(true);
    const again = await sendDocumentRequestAction(null, form({ companyId, requestId }));
    expect(again.ok).toBe(false);
    mocks.requireCtx.mockReset();
  });
});
