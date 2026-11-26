import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { endService } from "@/server/client-services/end-service";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { pauseClientService } from "@/server/client-services/pause-client-service";
import { resumeClientService } from "@/server/client-services/resume-client-service";
import { listClientServices } from "@/server/client-services/list-client-services";
import { updateServiceParameters } from "@/server/client-services/update-service-parameters";
import { createCompany } from "@/server/companies/create-company";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Write services return a Proposal for agent callers; these tests always run as a person.
function written<T>(p: Promise<T>): Promise<Exclude<T, { changes: unknown }>> {
  return p as Promise<Exclude<T, { changes: unknown }>>;
}

// The engine is mocked: each cycle yields one FILE deadline on the period end.
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    {
      key: "FILE",
      label: "File",
      dueDate: input.periodEnd,
      statutoryDueDate: input.periodEnd,
      milestones: [{ key: "FILE", label: "File", date: input.periodEnd }],
    },
  ]),
}));

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"],
  ["companies", "READ"],
  ["services", "CREATE"],
  ["services", "READ"],
  ["services", "UPDATE"],
  ["deadlines", "CREATE"],
  ["deadlines", "READ"],
  ["deadlines", "UPDATE"],
];

async function tenant() {
  const ws = await makeWorkspace("svc");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "202699001K", name: "Kopi Lane Holdings" });
  const catalog = await makeServiceCatalog(ws.id);
  return { ws, ctx, company, catalog };
}

describe("client services", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("assigns a variant with a MISSING_INPUT rule until the required parameter is entered", async () => {
    const { ws, ctx, company, catalog } = await tenant();
    const { service, rules } = await written(assignServiceVariant(ctx, {
      companyId: company.id,
      serviceVariantId: catalog.variant.id,
      startDate: "2026-01-01",
      parameterValues: {},
    }));
    expect(service.familyName).toBe("Corporate secretarial");
    expect(rules).toHaveLength(1);
    expect(rules[0]?.applicabilityState).toBe("MISSING_INPUT");
    expect(rules[0]?.applicabilityReason).toContain("ya");

    await written(updateServiceParameters(ctx, { clientServiceId: service.id, ruleId: catalog.rule.id, parameterValues: { ya: 2026 } }));
    const [listed] = await listClientServices(ctx, { companyId: company.id });
    expect(listed?.rules[0]?.applicabilityState).toBe("APPLICABLE");

    const audits = await db.auditLog.findMany({ where: { workspaceId: ws.id, action: "CLIENT_SERVICE_ASSIGNED" } });
    expect(audits).toHaveLength(1);
  });

  it("refuses a second active service of the same variant", async () => {
    const { ctx, company, catalog } = await tenant();
    const input = { companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } };
    await written(assignServiceVariant(ctx, input));
    await expect(assignServiceVariant(ctx, input)).rejects.toBeInstanceOf(ConflictError);
  });

  it("generates cycles once, then adds nothing on a second run", async () => {
    const { ctx, company, catalog } = await tenant();
    const { service } = await written(assignServiceVariant(ctx, {
      companyId: company.id,
      serviceVariantId: catalog.variant.id,
      startDate: "2026-01-01",
      parameterValues: { ya: 2026 },
    }));
    const first = await written(generateServiceCycles(ctx, { clientServiceId: service.id }));
    expect(first.cyclesCreated).toBeGreaterThanOrEqual(1);
    expect(first.occurrencesCreated).toBe(first.cyclesCreated);
    const second = await written(generateServiceCycles(ctx, { clientServiceId: service.id }));
    expect(second).toEqual({ cyclesCreated: 0, occurrencesCreated: 0 });
  });

  it("pauses and resumes a service, keeping its deadlines, and lists the saved parameter values", async () => {
    const { ctx, company, catalog } = await tenant();
    const { service } = await written(assignServiceVariant(ctx, {
      companyId: company.id,
      serviceVariantId: catalog.variant.id,
      startDate: "2026-01-01",
      parameterValues: { ya: 2026 },
    }));
    await written(generateServiceCycles(ctx, { clientServiceId: service.id }));
    const open = await db.deadlineOccurrence.count({ where: { clientServiceId: service.id, status: "OPEN" } });
    const paused = await written(pauseClientService(ctx, { clientServiceId: service.id, reason: "Waiting for contract" }));
    expect(paused.status).toBe("PAUSED");
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id, status: "OPEN" } })).toBe(open);
    await expect(pauseClientService(ctx, { clientServiceId: service.id })).rejects.toBeInstanceOf(ConflictError);
    const listed = await listClientServices(ctx, { companyId: company.id });
    expect(listed[0]?.rules[0]?.parameterValues).toMatchObject({ ya: 2026 });
    const resumed = await written(resumeClientService(ctx, { clientServiceId: service.id }));
    expect(resumed.status).toBe("ACTIVE");
    await expect(resumeClientService(ctx, { clientServiceId: service.id })).rejects.toBeInstanceOf(ConflictError);
  });

  it("ends a service and cancels open deadlines due after the end date", async () => {
    const { ctx, company, catalog } = await tenant();
    const { service } = await written(assignServiceVariant(ctx, {
      companyId: company.id,
      serviceVariantId: catalog.variant.id,
      startDate: "2026-01-01",
      parameterValues: { ya: 2026 },
    }));
    await written(generateServiceCycles(ctx, { clientServiceId: service.id }));
    const result = await written(endService(ctx, { clientServiceId: service.id, endDate: "2026-06-30" }));
    expect(result.service.status).toBe("ENDED");
    expect(result.cancelledCount).toBeGreaterThanOrEqual(1);
    const cancelled = await db.deadlineOccurrence.findMany({ where: { clientServiceId: service.id, status: "CANCELLED" } });
    expect(cancelled.every((o) => o.operativeDueDate > new Date("2026-06-30T00:00:00.000Z"))).toBe(true);
    await expect(endService(ctx, { clientServiceId: service.id, endDate: "2026-07-01" })).rejects.toBeInstanceOf(ConflictError);
  });
});
