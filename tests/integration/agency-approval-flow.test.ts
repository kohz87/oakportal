import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { applyProposal } from "@/server/intake/apply-proposal";
import { deleteRecordProposalTool } from "@/server/mcp/tools/delete-record-proposal";
import { waiveOccurrenceProposalTool } from "@/server/mcp/tools/waive-occurrence-proposal";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

// Goes through the real applyProposal, the way the intake inbox does. intake:approve alone must not be enough for a high-risk change.
const AGENT_GRANTS: [string, PermissionAction][] = [["billing", "UPDATE"], ["companies", "DELETE"]];
const INBOX: [string, PermissionAction][] = [["intake", "READ"], ["intake", "APPROVE"]];

let workspaceId = "";
let agent: Ctx;
let limited: Ctx;
let full: Ctx;

async function ctxWith(name: string, grants: [string, PermissionAction][]): Promise<Ctx> {
  const role = await makeRole(workspaceId, grants);
  const user = await makeUser({ name });
  await makeMembership(user.id, workspaceId, role.id);
  return personCtx(user.id, workspaceId, role.id);
}

beforeAll(async () => {
  ({ workspaceId } = await createTestWorkspace(db, "agency-approval"));
  const creatorRole = await makeRole(workspaceId, AGENT_GRANTS);
  const creator = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(creator.id, workspaceId, creatorRole.id);
  agent = { ...personCtx(creator.id, workspaceId, creatorRole.id), actor: "agent", channel: "mcp", actorName: "Desk helper (agent)" };
  limited = await ctxWith("Priya Raman", INBOX);
  full = await ctxWith("Daniel Ong", [...INBOX, ...AGENT_GRANTS]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

async function makeCompany(label: string) {
  return db.company.create({ data: { workspaceId, uen: "T" + uniqueSuffix().slice(0, 8).toUpperCase() + "K", name: label } });
}

async function makeOpenOccurrence() {
  const suffix = uniqueSuffix();
  const company = await makeCompany("Kopi Lane Holdings " + suffix);
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Tax" } });
  const variant = await db.serviceVariant.create({ data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual", serviceCadence: "ANNUALLY" } });
  const service = await db.clientService.create({
    data: { workspaceId, companyId: company.id, serviceVariantId: variant.id, familyName: "Tax", serviceName: "Tax filing", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2028-01-01"), status: "ACTIVE", billingDisposition: "CONFIGURED" },
  });
  const line = await db.clientServiceFeeLine.create({
    data: { workspaceId, clientServiceId: service.id, description: "Filing fee", billingFrequency: "ANNUALLY", displayOrder: 0, amountCents: BigInt(150000), billingTiming: "PREPAID" } as never,
  });
  return db.billingOccurrence.create({
    data: {
      workspaceId, companyId: company.id, clientServiceId: service.id, feeLineId: line.id, billingPeriodKey: "YA2029", scheduleEntryKey: "test-" + suffix,
      generationKey: "approval-" + suffix, calculatedExpectedDate: dayKeyToDbDate("2029-06-01"), operativeExpectedDate: dayKeyToDbDate("2029-06-01"),
      baseAmountCents: BigInt(150000), baseCurrency: "SGD", operativeAmountCents: BigInt(150000), operativeCurrency: "SGD", status: "OPEN",
    } as never,
  });
}

const statusOf = async (id: string) => (await db.proposal.findUniqueOrThrow({ where: { id } })).status;

describe("billing proposal through applyProposal", () => {
  it("refuses an approver without billing:update, then applies for one who holds it", async () => {
    const occ = await makeOpenOccurrence();
    const { proposalId } = (await waiveOccurrenceProposalTool.run(agent, { occurrenceId: occ.id, reason: "Client goodwill" })) as { proposalId: string };
    await acceptAllFields(limited, { proposalId });
    await expect(applyProposal(limited, { proposalId })).rejects.toThrow(/Approving this needs/);
    expect(await statusOf(proposalId)).toBe("PENDING");
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: occ.id } })).status).toBe("OPEN");

    await applyProposal(full, { proposalId });
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: occ.id } })).status).toBe("WAIVED");
    expect(await statusOf(proposalId)).not.toBe("PENDING");
  });
});

describe("delete proposal through applyProposal", () => {
  it("refuses an approver without companies:delete, then applies for one who holds it", async () => {
    const company = await makeCompany("Harbourline Logistics");
    const { proposalId } = (await deleteRecordProposalTool.run(agent, { kind: "company", id: company.id, reason: "Duplicate record" })) as { proposalId: string };
    await acceptAllFields(limited, { proposalId });
    await expect(applyProposal(limited, { proposalId })).rejects.toThrow(/Approving this needs/);
    expect(await statusOf(proposalId)).toBe("PENDING");
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).deletedAt).toBeNull();

    await applyProposal(full, { proposalId });
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).deletedAt).not.toBeNull();
    expect(await statusOf(proposalId)).not.toBe("PENDING");
  });
});
