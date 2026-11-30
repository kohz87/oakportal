import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { applyAddService } from "@/server/intake/appliers/apply-add-service";
import { addServiceProposalTool } from "@/server/mcp/tools/add-service-proposal";
import { listServiceCatalogueTool } from "@/server/mcp/tools/list-service-catalogue";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

// Only the cycle step is wrapped, so one test can make it fail once and then check that a re-apply finishes the job.
vi.mock("@/server/client-services/generate-service-cycles", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/client-services/generate-service-cycles")>();
  return { generateServiceCycles: vi.fn(actual.generateServiceCycles) };
});

// Made-up data only. The agent and each approver hold different grants, so the approver checks can be tested one at a time.
const AGENT_GRANTS: [string, PermissionAction][] = [["catalog", "READ"], ["services", "READ"], ["services", "CREATE"]];
const FULL_GRANTS: [string, PermissionAction][] = [
  ["catalog", "READ"], ["services", "READ"], ["services", "CREATE"], ["deadlines", "READ"], ["deadlines", "CREATE"], ["deadlines", "UPDATE"],
  ["companies", "READ"], ["intake", "READ"], ["intake", "APPROVE"],
];
const NO_DEADLINES: [string, PermissionAction][] = [["catalog", "READ"], ["services", "CREATE"], ["intake", "APPROVE"]];
const NO_CATALOG: [string, PermissionAction][] = [["services", "CREATE"], ["deadlines", "CREATE"], ["intake", "APPROVE"]];
const NO_SERVICES: [string, PermissionAction][] = [["catalog", "READ"], ["deadlines", "CREATE"], ["intake", "APPROVE"]];
const ADDED_ACTION = "INTAKE_SERVICE_ADDED";

let workspaceId = "";
let agent: Ctx;
let approver: Ctx;
let lowDeadlines: Ctx;
let lowServices: Ctx;
let lowCatalog: Ctx;
let variantId = "";

async function userCtx(name: string, grants: [string, PermissionAction][]): Promise<Ctx> {
  const user = await makeUser({ name });
  const role = await makeRole(workspaceId, grants);
  await makeMembership(user.id, workspaceId, role.id);
  return personCtx(user.id, workspaceId, role.id);
}

// One default fee line, so the proposal and the applied service both have something to compare.
async function addFee(variant: string): Promise<void> {
  await db.serviceVariantFeeTemplate.create({
    data: { workspaceId, variantId: variant, description: "Annual filing fee", defaultAmountCents: BigInt(150000), currency: "SGD", billingFrequency: "ANNUALLY", billingTiming: "PREPAID", displayOrder: 0 },
  });
}

async function freshVariant(): Promise<string> {
  const catalog = await makeServiceCatalog(workspaceId);
  await addFee(catalog.variant.id);
  return catalog.variant.id;
}

async function makeCompany() {
  const suffix = uniqueSuffix();
  return db.company.create({ data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Kopi Lane " + suffix } });
}

// Runs the agent's tool and returns the proposal id it made.
async function proposeAdd(companyId: string, serviceVariantId: string, extra: Record<string, unknown> = {}): Promise<string> {
  const out = (await addServiceProposalTool.run(agent, { companyId, serviceVariantId, reason: "Client asked for the filing service", startDate: "2026-07-01", ...extra })) as { proposalId: string };
  return out.proposalId;
}

// Applies an approved proposal the way the intake inbox would hand it to the applier: its stored row and its field rows.
async function applyAs(ctx: Ctx, proposalId: string): Promise<void> {
  const proposal = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
  const fields = await db.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
  await applyAddService(ctx, proposal, fields);
}

async function serviceCount(companyId: string): Promise<number> {
  return db.clientService.count({ where: { companyId } });
}

async function statusOf(proposalId: string): Promise<string> {
  return (await db.proposal.findFirstOrThrow({ where: { id: proposalId }, select: { status: true } })).status;
}

beforeAll(async () => {
  workspaceId = (await createTestWorkspace(db, "add-service")).workspaceId;
  agent = { ...(await userCtx("Mei Ling Tan", AGENT_GRANTS)), actor: "agent", channel: "mcp", actorName: "Desk helper (agent)" };
  approver = await userCtx("Daniel Ong", FULL_GRANTS);
  lowDeadlines = await userCtx("Priya Nair", NO_DEADLINES);
  lowServices = await userCtx("Wei Jie Lim", NO_SERVICES);
  lowCatalog = await userCtx("Hui Min Koh", NO_CATALOG);
  variantId = await freshVariant();
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("list_service_catalogue", () => {
  it("lists only active families and variants, with their fee lines", async () => {
    const suffix = uniqueSuffix();
    const retired = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Retired family", isActive: false } });
    const hiddenVariant = await db.serviceVariant.create({ data: { workspaceId, familyId: retired.id, code: "VAR_" + suffix, name: "Hidden", serviceCadence: "ANNUALLY" } });
    const archivedVariant = await db.serviceVariant.create({ data: { workspaceId, familyId: (await makeServiceCatalog(workspaceId)).family.id, code: "ARC_" + suffix, name: "Archived", serviceCadence: "ANNUALLY", isActive: false } });
    const out = (await listServiceCatalogueTool.run(agent, {})) as { families: { familyId: string; variants: { id: string; alreadyActive: boolean; fees: { description: string; amount: string | null }[] }[] }[] };
    const ids = out.families.flatMap((f) => f.variants.map((v) => v.id));
    expect(ids).toContain(variantId);
    expect(ids).not.toContain(hiddenVariant.id);
    expect(ids).not.toContain(archivedVariant.id);
    expect(out.families.map((f) => f.familyId)).not.toContain(retired.id);
    const mine = out.families.flatMap((f) => f.variants).find((v) => v.id === variantId);
    expect(mine?.alreadyActive).toBe(false);
    expect(mine?.fees[0]?.description).toBe("Annual filing fee");
    expect(mine?.fees[0]?.amount).toMatch(/1,?500\.00/);
  });

  it("marks a variant the company already has active", async () => {
    const company = await makeCompany();
    await assignServiceVariant(approver, { companyId: company.id, serviceVariantId: variantId, startDate: "2026-07-01", parameterValues: {} });
    const out = (await listServiceCatalogueTool.run(agent, { companyId: company.id })) as { families: { variants: { id: string; alreadyActive: boolean }[] }[] };
    const mine = out.families.flatMap((f) => f.variants).find((v) => v.id === variantId);
    expect(mine?.alreadyActive).toBe(true);
  });
});

describe("add_service_proposal", () => {
  it("creates a pending proposal whose fields name the variant, its fee lines and the start date", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(proposal).toMatchObject({ status: "PENDING", sourceKind: "AGENT", resource: "services", companyId: company.id });
    expect(proposal.changes).toMatchObject({ op: "addService", serviceVariantId: variantId, startDate: "2026-07-01" });
    const fields = await db.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
    expect(fields.map((f) => f.fieldKey)).toEqual(["service.add", "service.startDate", "service.reason"]);
    expect(fields[0]?.label).toMatch(/Annual filing fee 1500\.00 SGD annually/);
  });

  it("defaults the start date to today in Singapore", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId, { startDate: undefined });
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(proposal.changes).toMatchObject({ startDate: singaporeDayKey(new Date()) });
  });

  it("refuses an inactive variant", async () => {
    const company = await makeCompany();
    const retiredVariant = await freshVariant();
    await db.serviceVariant.update({ where: { id: retiredVariant }, data: { isActive: false } });
    await expect(proposeAdd(company.id, retiredVariant)).rejects.toThrow("Service variant not found or not active.");
  });

  it("refuses a deleted company", async () => {
    const company = await makeCompany();
    await db.company.update({ where: { id: company.id }, data: { deletedAt: new Date() } });
    await expect(proposeAdd(company.id, variantId)).rejects.toThrow("Company not found.");
  });

  it("refuses a company that already has an active service of the variant", async () => {
    const company = await makeCompany();
    await assignServiceVariant(approver, { companyId: company.id, serviceVariantId: variantId, startDate: "2026-07-01", parameterValues: {} });
    await expect(proposeAdd(company.id, variantId)).rejects.toThrow("This company already has an active service of this variant.");
  });

  it("refuses a second pending proposal for the same company and variant", async () => {
    const company = await makeCompany();
    await proposeAdd(company.id, variantId);
    await expect(proposeAdd(company.id, variantId)).rejects.toThrow("A proposal for this is already waiting in the inbox.");
  });

  it("refuses an ID number typed into the reason", async () => {
    const company = await makeCompany();
    await expect(proposeAdd(company.id, variantId, { reason: "Owner NRIC S1234567A" })).rejects.toThrow("Remove ID numbers and secrets");
  });
});

describe("applying an approved add-service proposal", () => {
  it("adds the service with the same rules and fee lines as a person's assign, and records the marker", async () => {
    const applied = await makeCompany();
    const twin = await makeCompany();
    const proposalId = await proposeAdd(applied.id, variantId);
    await applyAs(approver, proposalId);
    await assignServiceVariant(approver, { companyId: twin.id, serviceVariantId: variantId, startDate: "2026-07-01", parameterValues: {} });
    const [mine, theirs] = await Promise.all([
      db.clientService.findFirstOrThrow({ where: { companyId: applied.id } }),
      db.clientService.findFirstOrThrow({ where: { companyId: twin.id } }),
    ]);
    expect(mine).toMatchObject({ serviceVariantId: variantId, status: "ACTIVE", serviceName: theirs.serviceName, familyName: theirs.familyName });
    const rules = (id: string) => db.clientServiceDeadlineRule.findMany({ where: { clientServiceId: id }, orderBy: { ruleId: "asc" }, select: { ruleId: true, enabled: true, applicabilityState: true } });
    const fees = (id: string) => db.clientServiceFeeLine.findMany({ where: { clientServiceId: id }, orderBy: { displayOrder: "asc" }, select: { description: true, amountCents: true, billingFrequency: true, billingTiming: true } });
    expect(await rules(mine.id)).toEqual(await rules(theirs.id));
    expect(await fees(mine.id)).toEqual(await fees(theirs.id));
    expect((await fees(mine.id)).length).toBe(1);
    expect(await db.auditLog.findFirst({ where: { proposalId, action: ADDED_ACTION } })).not.toBeNull();
  });

  it("refuses a duplicate active service added after the proposal, and leaves the item pending", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    await assignServiceVariant(approver, { companyId: company.id, serviceVariantId: variantId, startDate: "2026-07-01", parameterValues: {} });
    await expect(applyAs(approver, proposalId)).rejects.toThrow("This company already has an active service of this variant.");
    expect(await serviceCount(company.id)).toBe(1);
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("refuses when a fee changed after the proposal", async () => {
    const vid = await freshVariant();
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, vid);
    await db.serviceVariantFeeTemplate.updateMany({ where: { variantId: vid }, data: { defaultAmountCents: BigInt(200000) } });
    await expect(applyAs(approver, proposalId)).rejects.toThrow("changed since the proposal");
    expect(await serviceCount(company.id)).toBe(0);
  });

  it("refuses when the variant was deactivated after the proposal", async () => {
    const vid = await freshVariant();
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, vid);
    await db.serviceVariant.update({ where: { id: vid }, data: { isActive: false } });
    await expect(applyAs(approver, proposalId)).rejects.toThrow("Service variant not found or not active.");
    expect(await serviceCount(company.id)).toBe(0);
  });

  it("refuses when the company was deleted after the proposal", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    await db.company.update({ where: { id: company.id }, data: { deletedAt: new Date() } });
    await expect(applyAs(approver, proposalId)).rejects.toThrow("Company not found.");
    expect(await serviceCount(company.id)).toBe(0);
  });

  it("refuses an approver without deadlines:create, and adds nothing", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    await expect(applyAs(lowDeadlines, proposalId)).rejects.toThrow("Approving this needs the deadlines create permission");
    expect(await serviceCount(company.id)).toBe(0);
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("refuses an approver without services:create, and adds nothing", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    await expect(applyAs(lowServices, proposalId)).rejects.toThrow("Approving this needs the services create permission");
    expect(await serviceCount(company.id)).toBe(0);
  });

  it("refuses an approver without catalog:read, and adds nothing", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    await expect(applyAs(lowCatalog, proposalId)).rejects.toThrow("Approving this needs the catalogue read permission");
    expect(await serviceCount(company.id)).toBe(0);
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("refuses when the item was re-linked to another company, and adds nothing", async () => {
    const company = await makeCompany();
    const other = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    await db.proposal.update({ where: { id: proposalId }, data: { companyId: other.id } });
    await expect(applyAs(approver, proposalId)).rejects.toThrow("This item is linked to another company. Propose it again.");
    expect(await serviceCount(company.id)).toBe(0);
    expect(await serviceCount(other.id)).toBe(0);
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("a cycle failure keeps the service, and a re-apply only generates the cycles", async () => {
    const company = await makeCompany();
    const proposalId = await proposeAdd(company.id, variantId);
    vi.mocked(generateServiceCycles).mockClear();
    vi.mocked(generateServiceCycles).mockRejectedValueOnce(new Error("Cycle step down for the test"));
    await expect(applyAs(approver, proposalId)).rejects.toThrow("Cycle step down for the test");
    expect(await serviceCount(company.id)).toBe(1);
    expect(await db.auditLog.count({ where: { proposalId, action: ADDED_ACTION } })).toBe(1);
    await applyAs(approver, proposalId);
    expect(await serviceCount(company.id)).toBe(1);
    expect(await db.auditLog.count({ where: { proposalId, action: ADDED_ACTION } })).toBe(1);
    expect(vi.mocked(generateServiceCycles)).toHaveBeenCalledTimes(2);
  });
});
