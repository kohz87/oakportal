import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { approveAgentProposal } from "@/server/intake/approve-agent-proposal";
import { approveFinancialExtraction } from "@/server/vault/financial/approve-financial-extraction";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { versionOf } from "./helpers/version-of";

vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["vault", "APPROVE"],
  ["intake", "READ"], ["intake", "APPROVE"],
];

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;
let noVaultApproval: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("vault-fin-applier", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score (made up)" };
  const role = await makeRole(staff.workspaceId, [["vault", "READ"], ["vault", "UPDATE"], ["intake", "READ"], ["intake", "APPROVE"]]);
  noVaultApproval = personCtx(staff.userId, staff.workspaceId, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
});

async function newDocument(name: string): Promise<string> {
  const result = await uploadVaultDocument(staff.ctx, {
    file: { name, type: "application/pdf", bytes: await makePdfBytes(["Made-up invoice from Harbourline Logistics " + name]) },
    companyId: staff.company.id,
    category: "ACCOUNTS_PAYABLE",
    source: "STAFF",
  });
  return result.documentId;
}

async function proposed(result: Awaited<ReturnType<typeof updateFinancialExtraction>>): Promise<string> {
  if (result.kind !== "proposed") throw new Error("expected a proposal");
  return result.proposalId;
}

const LINE = { description: "Freight, Tuas to Jurong", quantity: "1", unitPrice: "100.00", amount: "100.00" };

describe("approving an agent's financial proposals", () => {
  it("saves the details and approves the reading as the approving person", async () => {
    const documentId = await newDocument("HL-0001.pdf");
    const update = await proposed(
      await updateFinancialExtraction(agent, {
        documentId, vendorName: "Harbourline Logistics Pte. Ltd.", currency: "sgd", subtotal: "100.00", tax: "9.00", total: "109.00", lines: [LINE],
      }),
    );
    expect(await db.vaultFinancialExtraction.count({ where: { documentId } })).toBe(0);

    await approveAgentProposal(staff.ctx, { proposalId: update });
    const row = await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } });
    expect(row).toMatchObject({ vendorName: "Harbourline Logistics Pte. Ltd.", currency: "SGD", reviewStatus: "IN_REVIEW" });
    expect(row.totalCents).toBe(BigInt(10900));
    expect((await db.proposal.findUniqueOrThrow({ where: { id: update } })).status).toBe("APPROVED");
    const updated = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FINANCIAL_UPDATED", resourceId: row.id } });
    expect(updated.actorType).toBe("PERSON");
    expect(updated.actorId).toBe(staff.userId);

    const approval = await proposed(await approveFinancialExtraction(agent, { documentId }));
    expect((await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } })).reviewStatus).toBe("IN_REVIEW");
    await approveAgentProposal(staff.ctx, { proposalId: approval });
    const approved = await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } });
    expect(approved.reviewStatus).toBe("APPROVED");
    expect(approved.approvedById).toBe(staff.userId);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FINANCIAL_APPROVED", resourceId: row.id } });
    expect(audit.actorType).toBe("PERSON");
  });

  it("leaves the proposal pending when the approver may not approve vault readings", async () => {
    const documentId = await newDocument("HL-0002.pdf");
    await updateFinancialExtraction(staff.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), total: "50.00" });
    const approval = await proposed(await approveFinancialExtraction(agent, { documentId }));
    await expect(approveAgentProposal(noVaultApproval, { proposalId: approval })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: approval } })).status).toBe("PENDING");
    expect((await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } })).reviewStatus).toBe("IN_REVIEW");
  });

  it("does not approve differences the agent did not acknowledge", async () => {
    const documentId = await newDocument("HL-0003.pdf");
    await updateFinancialExtraction(staff.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), subtotal: "100.00", total: "120.00", lines: [LINE] });
    const approval = await proposed(await approveFinancialExtraction(agent, { documentId }));
    await expect(approveAgentProposal(staff.ctx, { proposalId: approval })).rejects.toBeInstanceOf(ValidationError);
    expect((await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } })).reviewStatus).toBe("IN_REVIEW");
    expect((await db.proposal.findUniqueOrThrow({ where: { id: approval } })).status).toBe("PENDING");
  });

  it("refuses to apply an approval when the reading changed after the agent proposed it", async () => {
    const documentId = await newDocument("HL-0004.pdf");
    await updateFinancialExtraction(staff.ctx, { documentId, expectedUpdatedAt: null, subtotal: "100.00", total: "100.00", lines: [LINE] });
    const approval = await proposed(await approveFinancialExtraction(agent, { documentId }));
    const proposal = await db.proposal.findUniqueOrThrow({ where: { id: approval } });
    expect(JSON.stringify(proposal.changes)).toContain("Freight, Tuas to Jurong");
    await updateFinancialExtraction(staff.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), total: "999.00" });
    await expect(approveAgentProposal(staff.ctx, { proposalId: approval })).rejects.toBeInstanceOf(ConflictError);
    expect((await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } })).reviewStatus).toBe("IN_REVIEW");
  });
});
