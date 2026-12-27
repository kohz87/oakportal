import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { applyProposal } from "@/server/intake/apply-proposal";
import { deleteRecordProposalTool } from "@/server/mcp/tools/delete-record-proposal";
import { startBackupProposalTool } from "@/server/mcp/tools/start-backup-proposal";
import { workspaceSettingProposalTool } from "@/server/mcp/tools/workspace-setting-proposal";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Backups run for real. One test makes the next backup report FAILED, the way a broken backup is recorded.
vi.mock("@/server/backups/create-workspace-backup", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/backups/create-workspace-backup")>();
  return { ...actual, createWorkspaceBackup: vi.fn(actual.createWorkspaceBackup) };
});

type Run = { proposalId: string };

// The creator's role holds what the agent may propose. The full approver also has intake approval, the limited one does not hold
// the delete, settings or backup permissions, and the weak agent's creator may not propose deletes.
const GRANTS: [string, PermissionAction][] = [
  ["companies", "DELETE"],
  ["vault", "DELETE"],
  ["templates", "DELETE"],
  ["partials", "DELETE"],
  ["workspace", "UPDATE"],
  ["backup", "CREATE"],
];

async function setUp() {
  const ws = await makeWorkspace("delete-settings");
  const agentRole = await makeRole(ws.id, GRANTS);
  const creator = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(creator.id, ws.id, agentRole.id);
  const fullRole = await makeRole(ws.id, [...GRANTS, ["intake", "READ"], ["intake", "APPROVE"]]);
  const approverUser = await makeUser({ name: "Daniel Ong" });
  await makeMembership(approverUser.id, ws.id, fullRole.id);
  const limitedRole = await makeRole(ws.id, [["intake", "READ"], ["intake", "APPROVE"]]);
  const limitedUser = await makeUser({ name: "Priya Raman" });
  await makeMembership(limitedUser.id, ws.id, limitedRole.id);
  const weakRole = await makeRole(ws.id, [["intake", "READ"]]);
  const asAgent = (roleId: string): Ctx => ({ ...personCtx(creator.id, ws.id, roleId), actor: "agent", channel: "mcp", actorName: "Score" });
  return {
    workspaceId: ws.id,
    creatorId: creator.id,
    agent: asAgent(agentRole.id),
    weakAgent: asAgent(weakRole.id),
    approver: personCtx(approverUser.id, ws.id, fullRole.id),
    approverId: approverUser.id,
    limited: personCtx(limitedUser.id, ws.id, limitedRole.id),
  };
}

type Setup = Awaited<ReturnType<typeof setUp>>;
let s: Setup;

// Makes a setting proposal row directly, the way a forged or older row would look.
async function forgeSettingProposal(key: string, value: string): Promise<string> {
  const proposal = await db.proposal.create({
    data: {
      workspaceId: s.workspaceId,
      source: "AGENT",
      sourceKind: "AGENT",
      sourceName: "Score",
      resource: "workspace",
      title: "Forged setting",
      changes: { op: "updateWorkspaceSetting", key, from: "" },
      fields: { create: { fieldKey: "setting." + key, label: "Forged", incomingValue: value } },
    },
    select: { id: true },
  });
  return proposal.id;
}

// Applies through the real applyProposal, as the intake inbox does. A refused item is released and stays PENDING, which only this path shows.
async function applyAccepted(ctx: Ctx, proposalId: string): Promise<void> {
  await applyProposal(ctx, { proposalId });
}

async function statusOf(proposalId: string): Promise<string> {
  return (await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status;
}

async function newCompany(uen: string, name: string): Promise<string> {
  return (await db.company.create({ data: { workspaceId: s.workspaceId, uen, name } })).id;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  s = await setUp();
});

afterAll(async () => {
  await deleteTestWorkspace(db, s.workspaceId);
});

describe("bin proposals", () => {
  it("an agent's company delete waits for an approver, then moves the company to the bin", async () => {
    const companyId = await newCompany("202699101K", "Kopi Lane Holdings");
    const { proposalId } = (await deleteRecordProposalTool.run(s.agent, { kind: "company", id: companyId, reason: "Duplicate record" })) as Run;
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).deletedAt).toBeNull();
    await acceptAllFields(s.approver, { proposalId });
    await applyAccepted(s.approver, proposalId);
    const row = await db.company.findUniqueOrThrow({ where: { id: companyId } });
    expect(row.deletedAt).not.toBeNull();
    expect(row.deletedReason).toBe("Duplicate record");
    const audit = await db.auditLog.findFirst({ where: { workspaceId: s.workspaceId, action: "COMPANY_DELETED", resourceId: companyId } });
    expect(audit?.actorId).toBe(s.approverId);
  });

  it("moves a template, a section and a document to the bin, each as the approver", async () => {
    const template = await db.documentTemplate.create({
      data: { workspaceId: s.workspaceId, name: "Board Resolution", content: "<p>Kopi Lane</p>", createdById: s.creatorId },
    });
    const partial = await db.templatePartial.create({
      data: { workspaceId: s.workspaceId, name: "scope-of-work", displayName: "Scope of work", content: "<p>Scope</p>", createdById: s.creatorId },
    });
    const file = await db.storedFile.create({
      data: { workspaceId: s.workspaceId, storageKey: "test/bin-" + Date.now(), name: "statement.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: "0".repeat(64) },
    });
    const doc = await db.document.create({
      data: { workspaceId: s.workspaceId, fileId: file.id, documentType: "Statement", fileName: "Statement.pdf", originalFileName: "Statement.pdf", uploadedById: s.creatorId },
    });
    const items = [
      ["template", template.id],
      ["partial", partial.id],
      ["vault", doc.id],
    ] as const;
    for (const [kind, id] of items) {
      const { proposalId } = (await deleteRecordProposalTool.run(s.agent, { kind, id, reason: "Made-up test reason" })) as Run;
      if (kind === "partial") {
        const { title, fields } = await db.proposal.findUniqueOrThrow({ where: { id: proposalId }, include: { fields: true } });
        // The fields have no order of their own.
        expect([title, fields.map(({ label }) => label)]).toEqual(["Move to the recycle bin: Scope of work", expect.arrayContaining(["Move section Scope of work to the recycle bin"])]);
      }
      await acceptAllFields(s.approver, { proposalId });
      await applyAccepted(s.approver, proposalId);
    }
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } })).deletedAt).not.toBeNull();
    expect((await db.templatePartial.findUniqueOrThrow({ where: { id: partial.id } })).deletedAt).not.toBeNull();
    expect((await db.document.findUniqueOrThrow({ where: { id: doc.id } })).deletedAt).not.toBeNull();
  });

  it("an approver who lacks the delete permission cannot apply it, and the item stays pending", async () => {
    const companyId = await newCompany("202699102M", "Harbourline Logistics");
    const { proposalId } = (await deleteRecordProposalTool.run(s.agent, { kind: "company", id: companyId, reason: "Made-up" })) as Run;
    await acceptAllFields(s.limited, { proposalId });
    await expect(applyAccepted(s.limited, proposalId)).rejects.toThrow(/Approving this needs the companies delete permission/);
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).deletedAt).toBeNull();
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("refuses a proposal from an agent without the delete permission, a missing record, and a kind outside the bin", async () => {
    const companyId = await newCompany("202699103N", "Arun Nair Consulting");
    const weak = deleteRecordProposalTool.run(s.weakAgent, { kind: "company", id: companyId, reason: "Made-up" });
    await expect(weak).rejects.toBeInstanceOf(PermissionError);
    await expect(Promise.resolve().then(() => deleteRecordProposalTool.run(s.agent, { kind: "company", id: "missing-company", reason: "Made-up" }))).rejects.toThrow(/not found/);
    await expect(Promise.resolve().then(() => deleteRecordProposalTool.run(s.agent, { kind: "contact", id: companyId, reason: "Made-up" } as never))).rejects.toThrow();
  });
});

describe("workspace settings", () => {
  it("a firm name change waits for approval, then saves as the approver", async () => {
    const { proposalId } = (await workspaceSettingProposalTool.run(s.agent, { key: "workspace.name", value: "  Lim & Tan Partners  " })) as Run;
    expect((await db.workspace.findUniqueOrThrow({ where: { id: s.workspaceId } })).name).not.toBe("Lim & Tan Partners");
    await acceptAllFields(s.approver, { proposalId });
    await applyAccepted(s.approver, proposalId);
    expect((await db.workspace.findUniqueOrThrow({ where: { id: s.workspaceId } })).name).toBe("Lim & Tan Partners");
  });

  it("a firm address change keeps the firm UEN as it is", async () => {
    await db.workspace.update({ where: { id: s.workspaceId }, data: { firmUen: "T00AB0000X" } });
    const { proposalId } = (await workspaceSettingProposalTool.run(s.agent, { key: "firm.address", value: "1 Made-up Road #01-01" })) as Run;
    await acceptAllFields(s.approver, { proposalId });
    await applyAccepted(s.approver, proposalId);
    const ws = await db.workspace.findUniqueOrThrow({ where: { id: s.workspaceId } });
    expect(ws.firmAddress).toBe("1 Made-up Road #01-01");
    expect(ws.firmUen).toBe("T00AB0000X");
  });

  it("refuses a setting that changed after the proposal, and the item stays pending", async () => {
    const { proposalId } = (await workspaceSettingProposalTool.run(s.agent, { key: "workspace.name", value: "Arun & Co" })) as Run;
    await db.workspace.update({ where: { id: s.workspaceId }, data: { name: "Changed Firm Name" } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyAccepted(s.approver, proposalId)).rejects.toThrow(/changed after the proposal/);
    expect((await db.workspace.findUniqueOrThrow({ where: { id: s.workspaceId } })).name).toBe("Changed Firm Name");
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("refuses settings outside the allowlist, both at proposal time and for a forged row", async () => {
    await expect(Promise.resolve().then(() => workspaceSettingProposalTool.run(s.agent, { key: "smtp.host", value: "mail.example.test" } as never))).rejects.toThrow();
    const proposalId = await forgeSettingProposal("smtp.host", "mail.example.test");
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyAccepted(s.approver, proposalId)).rejects.toThrow(/cannot change that setting/);
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("an approver without workspace update cannot save a setting", async () => {
    const { proposalId } = (await workspaceSettingProposalTool.run(s.agent, { key: "firm.uen", value: "T00AB0001B" })) as Run;
    await acceptAllFields(s.limited, { proposalId });
    await expect(applyAccepted(s.limited, proposalId)).rejects.toThrow(/Approving this needs the workspace update permission/);
    expect(await statusOf(proposalId)).toBe("PENDING");
  });
});

describe("backup proposals", () => {
  it("a backup waits for approval, then runs as the approver and is audited", async () => {
    const before = await db.workspaceBackup.count({ where: { workspaceId: s.workspaceId } });
    const { proposalId } = (await startBackupProposalTool.run(s.agent, { name: "Made-up month end" })) as Run;
    expect(await db.workspaceBackup.count({ where: { workspaceId: s.workspaceId } })).toBe(before);
    await acceptAllFields(s.approver, { proposalId });
    await applyAccepted(s.approver, proposalId);
    expect(await db.workspaceBackup.count({ where: { workspaceId: s.workspaceId } })).toBe(before + 1);
    const row = await db.workspaceBackup.findFirstOrThrow({ where: { workspaceId: s.workspaceId, name: "Made-up month end" } });
    expect(row.createdById).toBe(s.approverId);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: s.workspaceId, action: "INTAKE_BACKUP_STARTED", proposalId } });
    expect(audit).not.toBeNull();
  });

  it("a failed backup stays in the inbox as pending", async () => {
    vi.mocked(createWorkspaceBackup).mockResolvedValueOnce({ status: "FAILED" } as unknown as Awaited<ReturnType<typeof createWorkspaceBackup>>);
    const { proposalId } = (await startBackupProposalTool.run(s.agent, {})) as Run;
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyAccepted(s.approver, proposalId)).rejects.toThrow(/The backup failed/);
    expect(await statusOf(proposalId)).toBe("PENDING");
    expect(await db.auditLog.count({ where: { workspaceId: s.workspaceId, action: "INTAKE_BACKUP_STARTED", proposalId } })).toBe(0);
  });

  it("an approver without backup create cannot start one", async () => {
    const { proposalId } = (await startBackupProposalTool.run(s.agent, {})) as Run;
    await acceptAllFields(s.limited, { proposalId });
    await expect(applyAccepted(s.limited, proposalId)).rejects.toThrow(/Approving this needs the backup create permission/);
    expect(await statusOf(proposalId)).toBe("PENDING");
  });
});
