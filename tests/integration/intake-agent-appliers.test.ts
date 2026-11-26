import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { acceptAllFields } from "@/server/intake/accept-all-fields";
import { applyProposal } from "@/server/intake/apply-proposal";
import { approveAgentProposal } from "@/server/intake/approve-agent-proposal";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { createAgentProposal } from "@/server/mcp/propose";
import { createTask } from "@/server/tasks/create-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["tasks", "CREATE"], ["tasks", "READ"],
  ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"],
  ["intake", "READ"], ["intake", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-agent-appliers-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
  staff = await makeVaultUser("agent-appliers", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" };
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

describe("approving an agent's task proposal", () => {
  it("creates the task as the approving person and marks the proposal applied", async () => {
    const made = (await createTask(agent, { title: "Prepare the year-end pack for Kopi Lane", companyId: staff.company.id, dueDate: "2026-12-31", priority: "HIGH" })) as {
      proposalId: string;
    };
    expect(await db.task.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
    await approveAgentProposal(staff.ctx, { proposalId: made.proposalId });
    const task = await db.task.findFirst({ where: { workspaceId: staff.workspaceId, title: "Prepare the year-end pack for Kopi Lane" } });
    expect(task?.priority).toBe("HIGH");
    expect(task?.companyId).toBe(staff.company.id);
    expect(task?.dueDate?.toISOString().slice(0, 10)).toBe("2026-12-31");
    const audit = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, action: "TASK_CREATED", resourceId: task?.id } });
    expect(audit?.actorId).toBe(staff.userId);
    expect(audit?.actorType).toBe("PERSON");
  });
});

describe("approving an agent's document request proposal", () => {
  it("sends the request to the listed primary contact only", async () => {
    const contact = await db.contact.create({
      data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
    });
    await db.companyContact.create({
      data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director", isPrimary: true },
    });
    const other = await db.contact.create({
      data: { workspaceId: staff.workspaceId, fullName: "Arun Nair", firstName: "Arun", lastName: "Nair" },
    });
    await db.companyContact.create({
      data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: other.id, relationship: "Director" },
    });
    await db.contactDetail.create({
      data: { workspaceId: staff.workspaceId, contactId: other.id, detailType: "EMAIL", value: "arun@kopilane.example", isPrimary: true },
    });
    await db.contactDetail.create({
      data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
    });
    const recipients = await listPrimaryRequestContacts(staff.ctx, staff.company.id);
    expect(recipients.map((r) => r.email)).toEqual(["mei.ling@kopilane.example"]);
    const { proposalId } = await createAgentProposal(agent, {
      resource: "vault",
      title: "Documents from client: Bank statement",
      summary: "Proposed a document request",
      companyId: staff.company.id,
      changes: { op: "createDocumentRequest", companyId: staff.company.id, items: ["Bank statement", "Sales ledger"], message: "For the year-end review.", dueDate: null },
      fields: [
        { fieldKey: "vault.request.items", label: "Documents to request", incomingValue: ["Bank statement", "Sales ledger"] },
        { fieldKey: "vault.request.recipients", label: "Send to", incomingValue: recipients.map(({ contactId, name, email }) => ({ contactId, name, email })) },
      ],
    });
    await acceptAllFields(staff.ctx, { proposalId });
    const result = await applyProposal(staff.ctx, { proposalId });
    expect(result.applied).toBe(2);
    const request = await db.clientRequest.findFirst({ where: { workspaceId: staff.workspaceId, companyId: staff.company.id } });
    expect(request?.sentAt).not.toBeNull();
    expect(await db.documentRequestItem.count({ where: { requestId: request?.id } })).toBe(2);
    expect(await db.documentRequestRecipient.count({ where: { requestId: request?.id } })).toBe(1);
    expect((await db.proposal.findUnique({ where: { id: proposalId } }))?.status).toBe("APPLIED");
  });

  it("mails nobody when the proposal lists no recipients", async () => {
    const { proposalId } = await createAgentProposal(agent, {
      resource: "vault",
      title: "Documents from client: Invoices",
      summary: "Proposed a document request",
      companyId: staff.company.id,
      changes: { op: "createDocumentRequest", companyId: staff.company.id, items: ["Invoices"], message: null, dueDate: null },
      fields: [{ fieldKey: "vault.request.items", label: "Documents to request", incomingValue: ["Invoices"] }],
    });
    await acceptAllFields(staff.ctx, { proposalId });
    const before = await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } });
    await expect(applyProposal(staff.ctx, { proposalId })).rejects.toThrow(/Nobody is mailed/);
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } })).toBe(before);
  });
});
