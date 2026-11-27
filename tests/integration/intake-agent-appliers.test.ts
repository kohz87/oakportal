import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { DOCUMENT_REQUEST_SENT_ACTION, documentRequestApplier } from "@/server/intake/appliers/document-request-applier";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { applyProposal } from "@/server/intake/apply-proposal";
import { approveAgentProposal } from "@/server/intake/approve-agent-proposal";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { createAgentProposal } from "@/server/mcp/propose";
import { requestDocumentsProposalTool } from "@/server/mcp/tools/request-documents-proposal";
import { createTask } from "@/server/tasks/create-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["tasks", "CREATE"], ["tasks", "READ"],
  ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"],
  ["intake", "READ"], ["intake", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;
// Like staff, plus contacts:read, which accepting recipients needs. staff itself has no contacts:read.
let approver: Ctx;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-agent-appliers-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
  staff = await makeVaultUser("agent-appliers", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" };
  const approverRole = await makeRole(staff.workspaceId, [...GRANTS, ["contacts", "READ"]]);
  const approverUser = await makeUser({ name: "Daniel Ong" });
  await makeMembership(approverUser.id, staff.workspaceId, approverRole.id);
  approver = personCtx(approverUser.id, staff.workspaceId, approverRole.id);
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

const ITEMS_KEY = "vault.request.items";
const RECIPIENTS_KEY = "vault.request.recipients";
const MESSAGE_KEY = "vault.request.message";
const NEW_LAYOUT = { op: "createDocumentRequest", fieldsVersion: 2 };

let meiLingId: string;

// Proposes a request the way the MCP tool does, then returns the proposal id and its fields by key.
async function propose(args: { items: string[]; message?: string; dueDate?: string }) {
  const out = (await requestDocumentsProposalTool.run(agent, { companyId: staff.company.id, ...args })) as { proposalId: string };
  const fields = await db.proposalField.findMany({ where: { proposalId: out.proposalId } });
  return { proposalId: out.proposalId, fieldOf: (key: string) => fields.find((f) => f.fieldKey === key) };
}

async function decide(fieldId: string | undefined, decision: "ACCEPTED" | "REJECTED") {
  await db.proposalField.update({ where: { id: fieldId }, data: { decision } });
}

describe("approving an agent's document request proposal", () => {
  beforeAll(async () => {
    const meiLing = await db.contact.create({
      data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
    });
    meiLingId = meiLing.id;
    await db.companyContact.create({
      data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: meiLing.id, relationship: "Director", isPrimary: true },
    });
    await db.contactDetail.create({
      data: { workspaceId: staff.workspaceId, contactId: meiLing.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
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
  });

  it("stores the contact id and the shown email, and sends the accepted message to the primary contact only", async () => {
    const recipients = await listPrimaryRequestContacts(staff.ctx, staff.company.id);
    expect(recipients.map((r) => r.email)).toEqual(["mei.ling@kopilane.example"]);
    const { proposalId, fieldOf } = await propose({ items: ["Bank statement", "Sales ledger"], message: "For the year-end review.", dueDate: "2026-12-15" });
    expect(fieldOf(RECIPIENTS_KEY)?.incomingValue).toEqual([{ contactId: meiLingId, email: "mei.ling@kopilane.example" }]);
    const stored = (await db.proposal.findUnique({ where: { id: proposalId } }))?.changes as Record<string, unknown>;
    expect(stored.message).toBeUndefined();
    expect(stored.dueDate).toBeUndefined();
    await acceptAllFields(approver, { proposalId });
    const result = await applyProposal(approver, { proposalId });
    expect(result.applied).toBe(4);
    const request = await db.clientRequest.findFirst({ where: { workspaceId: staff.workspaceId, message: "For the year-end review." } });
    expect(request?.sentAt).not.toBeNull();
    expect(request?.dueDate?.toISOString().slice(0, 10)).toBe("2026-12-15");
    expect(await db.documentRequestItem.count({ where: { requestId: request?.id } })).toBe(2);
    expect(await db.documentRequestRecipient.count({ where: { requestId: request?.id } })).toBe(1);
    expect((await db.proposal.findUnique({ where: { id: proposalId } }))?.status).toBe("APPLIED");
  });

  it("drops a rejected message: it is not mailed and never read from the stored changes", async () => {
    const { proposalId, fieldOf } = await propose({ items: ["Payroll summary"], message: "Pay to account 000-000 now." });
    await decide(fieldOf(ITEMS_KEY)?.id, "ACCEPTED");
    await decide(fieldOf(RECIPIENTS_KEY)?.id, "ACCEPTED");
    await decide(fieldOf(MESSAGE_KEY)?.id, "REJECTED");
    await applyProposal(approver, { proposalId });
    const [latest] = await db.clientRequest.findMany({ where: { workspaceId: staff.workspaceId }, orderBy: { createdAt: "desc" }, take: 1 });
    expect(latest?.sentAt).not.toBeNull();
    expect(latest?.message).toBeNull();
  });

  it("sends nothing when the documents field is rejected, even if the recipients are accepted", async () => {
    const { proposalId, fieldOf } = await propose({ items: ["Invoices"] });
    await decide(fieldOf(ITEMS_KEY)?.id, "REJECTED");
    await decide(fieldOf(RECIPIENTS_KEY)?.id, "ACCEPTED");
    const before = await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } });
    await expect(applyProposal(approver, { proposalId })).rejects.toThrow(/Accept the documents/);
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } })).toBe(before);
  });

  it("mails nobody when the proposal lists no recipients", async () => {
    const { proposalId } = await createAgentProposal(agent, {
      resource: "vault",
      title: "Documents from client: Invoices",
      summary: "Proposed a document request",
      companyId: staff.company.id,
      changes: { ...NEW_LAYOUT, companyId: staff.company.id },
      fields: [{ fieldKey: ITEMS_KEY, label: "Documents to request", incomingValue: ["Invoices"] }],
    });
    await acceptAllFields(approver, { proposalId });
    const before = await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } });
    await expect(applyProposal(approver, { proposalId })).rejects.toThrow(/Nobody is mailed/);
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } })).toBe(before);
  });

  it("refuses a proposal made before message and due date were fields", async () => {
    const { proposalId } = await createAgentProposal(agent, {
      resource: "vault",
      title: "Documents from client: Old",
      summary: "Proposed a document request",
      companyId: staff.company.id,
      changes: { op: "createDocumentRequest", companyId: staff.company.id, items: ["Old"], message: "Hidden text", dueDate: null },
      fields: [
        { fieldKey: ITEMS_KEY, label: "Documents to request", incomingValue: ["Old"] },
        { fieldKey: RECIPIENTS_KEY, label: "Send to", incomingValue: [{ contactId: meiLingId }] },
      ],
    });
    await acceptAllFields(approver, { proposalId });
    await expect(applyProposal(approver, { proposalId })).rejects.toThrow(/made before its message and due date/);
  });

  it("refuses a request proposal with another op, or one that did not come from an agent", async () => {
    const fields = [
      { fieldKey: ITEMS_KEY, label: "Documents to request", incomingValue: ["Ledger"] },
      { fieldKey: RECIPIENTS_KEY, label: "Send to", incomingValue: [{ contactId: meiLingId }] },
    ];
    const wrongOp = await createAgentProposal(agent, {
      resource: "vault", title: "x", summary: "x", companyId: staff.company.id,
      changes: { op: "somethingElse", fieldsVersion: 2 }, fields,
    });
    await acceptAllFields(approver, { proposalId: wrongOp.proposalId });
    await expect(applyProposal(approver, { proposalId: wrongOp.proposalId })).rejects.toThrow(/Only an agent's document request/);
    const notAgent = await createAgentProposal(agent, {
      resource: "vault", title: "y", summary: "y", companyId: staff.company.id, changes: NEW_LAYOUT, fields,
    });
    await db.proposal.update({ where: { id: notAgent.proposalId }, data: { sourceKind: "FORM" } });
    await acceptAllFields(approver, { proposalId: notAgent.proposalId });
    await expect(applyProposal(approver, { proposalId: notAgent.proposalId })).rejects.toThrow(/Only an agent's document request/);
  });

  it("needs contacts:read to accept the recipients, one field at a time or all at once", async () => {
    const { proposalId, fieldOf } = await propose({ items: ["Bank statement"] });
    await expect(acceptAllFields(staff.ctx, { proposalId })).rejects.toBeInstanceOf(PermissionError);
    await expect(decideProposalField(staff.ctx, { fieldId: fieldOf(RECIPIENTS_KEY)?.id, decision: "ACCEPTED" })).rejects.toBeInstanceOf(PermissionError);
    await expect(decideProposalField(staff.ctx, { fieldId: fieldOf(ITEMS_KEY)?.id, decision: "ACCEPTED" })).resolves.toBeTruthy();
    await expect(decideProposalField(approver, { fieldId: fieldOf(RECIPIENTS_KEY)?.id, decision: "ACCEPTED" })).resolves.toBeTruthy();
  });

  it("refuses to send when a recipient's email changed after it was shown, and when no email was kept", async () => {
    const { proposalId } = await propose({ items: ["Tax notice"] });
    await acceptAllFields(approver, { proposalId });
    const detail = await db.contactDetail.findFirstOrThrow({ where: { contactId: meiLingId, detailType: "EMAIL" } });
    await db.contactDetail.update({ where: { id: detail.id }, data: { value: "mei.ling@elsewhere.example" } });
    const before = await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } });
    await expect(applyProposal(approver, { proposalId })).rejects.toThrow(/not the one shown/);
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } })).toBe(before);
    await db.contactDetail.update({ where: { id: detail.id }, data: { value: "mei.ling@kopilane.example" } });
    const legacy = await createAgentProposal(agent, {
      resource: "vault", title: "z", summary: "z", companyId: staff.company.id, changes: { ...NEW_LAYOUT, companyId: staff.company.id },
      fields: [
        { fieldKey: ITEMS_KEY, label: "Documents to request", incomingValue: ["Ledger"] },
        { fieldKey: RECIPIENTS_KEY, label: "Send to", incomingValue: [{ contactId: meiLingId }] },
      ],
    });
    await acceptAllFields(approver, { proposalId: legacy.proposalId });
    await expect(applyProposal(approver, { proposalId: legacy.proposalId })).rejects.toThrow(/not the one shown/);
  });

  it("never accepts a document request in bulk: each field needs its own Accept, and nothing is sent without it", async () => {
    const { proposalId } = await propose({ items: ["Trial balance"], message: "Please send by Friday." });
    const ids = (await db.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } })).map((f) => f.id);
    await expect(acceptAndApplyProposal(approver, { proposalId, fieldIds: ids })).rejects.toBeInstanceOf(ValidationError);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId, message: "Please send by Friday." } })).toBe(0);
    for (const fieldId of ids) await decideProposalField(approver, { fieldId, decision: "ACCEPTED" });
    expect((await acceptAndApplyProposal(approver, { proposalId, fieldIds: ids })).outcome).toBe("APPLIED");
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId, message: "Please send by Friday." } })).toBe(1);
  });

  it("sends once per proposal: running the applier again does not mail the client again", async () => {
    const { proposalId } = await propose({ items: ["Fixed asset register"], message: "Once only." });
    await acceptAllFields(approver, { proposalId });
    await applyProposal(approver, { proposalId });
    const proposal = await db.proposal.findUniqueOrThrow({ where: { id: proposalId } });
    const fields = await db.proposalField.findMany({ where: { proposalId } });
    await documentRequestApplier.apply(approver, proposal, fields);
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId, message: "Once only." } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, proposalId, action: DOCUMENT_REQUEST_SENT_ACTION } })).toBe(1);
  });

  it("shows names and emails only to a viewer with contacts:read, and a count to everyone else", async () => {
    const { proposalId } = await propose({ items: ["Bank statement"] });
    const plain = await getIntakeItem(staff.ctx, { proposalId });
    const plainText = JSON.stringify(plain?.fields.find((f) => f.fieldKey === RECIPIENTS_KEY)?.incomingValue);
    expect(plainText).toBe('"1 primary contact"');
    const user = await makeUser({ name: "Mei Ling Tan" });
    const role = await makeRole(staff.workspaceId, [["intake", "READ"], ["vault", "READ"], ["contacts", "READ"]]);
    await makeMembership(user.id, staff.workspaceId, role.id);
    const viewer = await getIntakeItem(personCtx(user.id, staff.workspaceId, role.id), { proposalId });
    const shown = JSON.stringify(viewer?.fields.find((f) => f.fieldKey === RECIPIENTS_KEY)?.incomingValue);
    expect(shown).toContain("mei.ling@kopilane.example");
  });
});
