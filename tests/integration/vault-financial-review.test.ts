import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { approveFinancialExtraction } from "@/server/vault/financial/approve-financial-extraction";
import { getFinancialExtraction } from "@/server/vault/financial/get-financial-extraction";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { versionOf } from "./helpers/version-of";

vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE" | "APPROVE"][] = [
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["vault", "UPDATE"],
  ["vault", "APPROVE"],
];

let user: Awaited<ReturnType<typeof makeVaultUser>>;
let reviewerOnly: ReturnType<typeof personCtx>;
let agent: typeof user.ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("financial-review", GRANTS);
  const role = await makeRole(user.workspaceId, [
    ["vault", "READ"],
    ["vault", "UPDATE"],
  ]);
  reviewerOnly = personCtx(user.userId, user.workspaceId, role.id);
  agent = { ...user.ctx, actor: "agent", channel: "mcp", actorName: "Score (made up)" };
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

async function newDocument(name: string): Promise<string> {
  const result = await uploadVaultDocument(user.ctx, {
    file: { name, type: "application/pdf", bytes: await makePdfBytes(["Made-up receipt " + name]) },
    companyId: user.company.id,
    category: "ACCOUNTS_PAYABLE",
    source: "STAFF",
  });
  return result.documentId;
}

const PAPER_LINE = { description: "Printer paper", quantity: "2", unitPrice: "8.50", amount: "17.00" };

describe("financial review", () => {
  it("creates a reading by hand with a person's correction, and recalculates the totals check", async () => {
    const documentId = await newDocument("Receipt-by-hand.pdf");
    expect(await getFinancialExtraction(user.ctx, { documentId })).toBeNull();

    const created = await updateFinancialExtraction(user.ctx, {
      documentId,
      expectedUpdatedAt: null,
      vendorName: "Kopi Lane Supplies",
      subtotal: "17.00",
      tax: "",
      total: "17.00",
      currency: "sgd",
      lines: [PAPER_LINE],
    });
    expect(created.kind).toBe("done");
    if (created.kind !== "done") return;
    expect(created.value.reviewStatus).toBe("IN_REVIEW");
    expect(created.value.currency).toBe("SGD");
    expect(created.value.taxCents).toBeNull();
    expect(created.value.flags).toEqual([]);

    const changed = await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), total: "18.00" });
    if (changed.kind !== "done") throw new Error("expected a direct write");
    expect(changed.value.flags).toEqual([{ code: "TOTAL_MISMATCH", position: null, differenceCents: "100" }]);
    expect(changed.value.lines).toHaveLength(1);

    const audits = await db.auditLog.findMany({ where: { workspaceId: user.workspaceId, action: "FINANCIAL_UPDATED" } });
    expect(audits.length).toBeGreaterThanOrEqual(2);
  });

  it("refuses approval without the total, without acknowledging totals findings, and without the approve permission", async () => {
    const documentId = await newDocument("Receipt-approval.pdf");
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), lines: [PAPER_LINE], subtotal: "17.00", total: "18.00" });

    await expect(approveFinancialExtraction(reviewerOnly, { documentId, expectedUpdatedAt: (await versionOf(documentId)) ?? undefined, acknowledgeFlags: true })).rejects.toThrow(PermissionError);
    await expect(approveFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: (await versionOf(documentId)) ?? undefined })).rejects.toThrow(ValidationError);

    const noTotal = await newDocument("Receipt-no-total.pdf");
    await updateFinancialExtraction(user.ctx, { documentId: noTotal, expectedUpdatedAt: await versionOf(noTotal), vendorName: "Kopi Lane Supplies" });
    await expect(approveFinancialExtraction(user.ctx, { documentId: noTotal, expectedUpdatedAt: (await versionOf(noTotal)) ?? undefined })).rejects.toThrow(ValidationError);
  });

  it("approves a reading once with an audit row, then locks it", async () => {
    const documentId = await newDocument("Receipt-approve.pdf");
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), lines: [PAPER_LINE], subtotal: "17.00", total: "17.00" });

    const result = await approveFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: (await versionOf(documentId)) ?? undefined, acknowledgeFlags: false });
    expect(result.kind).toBe("done");
    if (result.kind !== "done") return;
    expect(result.value.reviewStatus).toBe("APPROVED");
    expect(result.value.approvedAt).not.toBeNull();

    const audit = await db.auditLog.findFirst({
      where: { workspaceId: user.workspaceId, action: "FINANCIAL_APPROVED", resourceId: (await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } })).id },
    });
    expect(audit).not.toBeNull();

    await expect(updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), vendorName: "Changed" })).rejects.toThrow(ConflictError);
    await expect(approveFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: (await versionOf(documentId)) ?? undefined })).rejects.toThrow(ConflictError);
  });

  it("approves with the totals findings acknowledged when a person chooses to", async () => {
    const documentId = await newDocument("Receipt-acknowledged.pdf");
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), lines: [PAPER_LINE], subtotal: "17.00", total: "18.00" });
    const result = await approveFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: (await versionOf(documentId)) ?? undefined, acknowledgeFlags: true });
    expect(result.kind === "done" && result.value.reviewStatus).toBe("APPROVED");
  });

  it("turns an agent's correction and approval into proposals and changes nothing", async () => {
    const documentId = await newDocument("Receipt-agent.pdf");
    const drafted = await updateFinancialExtraction(agent, { documentId, vendorName: "Drafted by agent", lines: [PAPER_LINE] });
    expect(drafted.kind).toBe("proposed");
    expect(await getFinancialExtraction(user.ctx, { documentId })).toBeNull();

    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: await versionOf(documentId), lines: [PAPER_LINE], subtotal: "17.00", total: "17.00" });
    const approval = await approveFinancialExtraction(agent, { documentId, acknowledgeFlags: false });
    expect(approval.kind).toBe("proposed");
    const view = await getFinancialExtraction(user.ctx, { documentId });
    expect(view?.reviewStatus).toBe("IN_REVIEW");

    const proposals = await db.proposal.findMany({ where: { workspaceId: user.workspaceId, resource: "vault" } });
    expect(proposals.length).toBeGreaterThanOrEqual(2);
    expect(proposals.every((row) => row.sourceKind === "AGENT" && row.status === "PENDING")).toBe(true);
  });


  it("refuses a save or an approval made on a reading that has changed since it was loaded", async () => {
    const documentId = await newDocument("Receipt-stale.pdf");
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: null, lines: [PAPER_LINE], subtotal: "17.00", total: "17.00" });
    const seen = await versionOf(documentId);
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: seen, total: "17.00", vendorName: "Kopi Lane Supplies" });
    await expect(updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: seen, vendorName: "Older view" })).rejects.toThrow(ConflictError);
    await expect(approveFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: seen ?? undefined })).rejects.toThrow(ConflictError);
    await expect(approveFinancialExtraction(user.ctx, { documentId })).rejects.toThrow(ValidationError);
    expect((await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } })).vendorName).toBe("Kopi Lane Supplies");
    const created = await newDocument("Receipt-two-creators.pdf");
    await updateFinancialExtraction(user.ctx, { documentId: created, expectedUpdatedAt: null, total: "5.00" });
    await expect(updateFinancialExtraction(user.ctx, { documentId: created, expectedUpdatedAt: null, total: "6.00" })).rejects.toThrow(ConflictError);
  });

  it("keeps the approved values in the audit row", async () => {
    const documentId = await newDocument("Receipt-snapshot.pdf");
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: null, lines: [PAPER_LINE], subtotal: "17.00", total: "17.00" });
    await approveFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: (await versionOf(documentId)) ?? undefined });
    const row = await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: user.workspaceId, action: "FINANCIAL_APPROVED", resourceId: row.id } });
    expect(JSON.stringify(audit.after)).toContain("Printer paper");
  });
});
