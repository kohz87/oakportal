// @vitest-environment node
import "./load-test-env";
import { describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { PermissionError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { previewServiceDeadlineSetup } from "@/server/client-services/preview-service-deadline-setup";
import { setServiceOwner } from "@/server/client-services/set-service-owner";
import { setupServiceDeadlines } from "@/server/client-services/setup-service-deadlines";
import { changeServiceStatusAction } from "../../src/app/(staff)/services/actions/change-service-status-action";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

// The date engine is mocked: each deadline is due on its period end, so the dates are known.
const state = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => state.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

const FULL: [string, PermissionAction][] = [
  ["services", "READ"],
  ["services", "UPDATE"],
  ["companies", "UPDATE"],
  ["deadlines", "CREATE"],
  ["deadlines", "READ"],
  ["deadlines", "UPDATE"],
];
// Can read and create deadlines but may not update services.
// Can create deadlines and update services, but may not update companies (so may not change an owner).
const NO_COMPANY_UPDATE = FULL.filter(([resource, action]) => !(resource === "companies" && action === "UPDATE"));
// Can read services and update companies, but may not create deadlines.
const NO_DEADLINE_CREATE = FULL.filter(([resource, action]) => !(resource === "deadlines" && action === "CREATE"));
const NO_SERVICE_UPDATE = FULL.filter(([resource, action]) => !(resource === "services" && action === "UPDATE"));

// A client with a year end and an active service that has no rule rows and no deadlines (the shape an import leaves).
async function fixture(label: string, grants = FULL) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const catalog = await makeServiceCatalog(ws.id);
  // No required input, so a rule row made from the service type is ready to calculate.
  await db.deadlineRuleParameterDefinition.deleteMany({ where: { ruleVersionId: catalog.version.id } });
  const company = await db.company.create({
    data: {
      workspaceId: ws.id,
      uen: "T" + uniqueSuffix().slice(0, 8).toUpperCase() + "K",
      name: "Kopi Lane Holdings " + uniqueSuffix(),
      financialYearEndDay: 31,
      financialYearEndMonth: 12,
      incorporationDate: dayKeyToDbDate("2020-03-01"),
    },
  });
  const service = await db.clientService.create({
    data: {
      workspaceId: ws.id, companyId: company.id, serviceVariantId: catalog.variant.id, familyName: "Corporate secretarial",
      serviceName: "Annual compliance", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2023-01-01"), status: "ACTIVE", source: "MANUAL",
    },
  });
  return { ws, ctx, user, role, catalog, company, service };
}

// The counts a person confirms, taken from a preview.
function seen(preview: Awaited<ReturnType<typeof previewServiceDeadlineSetup>>) {
  return { rulesToAttach: preview.rulesToAttach, toAdd: preview.toAdd, toLink: preview.toLink, toRedate: preview.toRedate, toCancel: preview.toCancel };
}
const NOTHING = { rulesToAttach: 0, toAdd: 0, toLink: 0, toRedate: 0, toCancel: 0 };

describe("previewServiceDeadlineSetup and setupServiceDeadlines", () => {
  it("previews the counts without writing, then adds exactly that, and a second run changes nothing", async () => {
    const { ctx, service } = await fixture("setup-counts");
    const preview = await previewServiceDeadlineSetup(ctx, { serviceId: service.id });
    expect(preview.rulesToAttach).toBe(1);
    expect(preview.toAdd).toBeGreaterThan(0);
    expect(preview).toMatchObject({ toLink: 0, toRedate: 0, toCancel: 0, canRun: true });
    expect(await db.clientServiceDeadlineRule.count({ where: { clientServiceId: service.id } })).toBe(0);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(0);

    const result = await setupServiceDeadlines(ctx, { serviceId: service.id, expected: seen(preview) });
    expect(result).toMatchObject({ rulesAttached: 1, created: preview.toAdd, linked: 0 });
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(preview.toAdd);

    const again = await previewServiceDeadlineSetup(ctx, { serviceId: service.id });
    expect(again).toMatchObject({ rulesToAttach: 0, toAdd: 0, toLink: 0, toRedate: 0, toCancel: 0, canRun: false });
    const second = await setupServiceDeadlines(ctx, { serviceId: service.id, expected: seen(again) });
    expect(second).toMatchObject({ rulesAttached: 0, created: 0, linked: 0, redated: 0, cancelled: 0 });
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(preview.toAdd);
  });

  it("counts a deadline the client already holds for the same filing as one to link, and links it on confirm", async () => {
    const { ctx, service, company, catalog } = await fixture("setup-link");
    const first = await previewServiceDeadlineSetup(ctx, { serviceId: service.id });
    // Make one of the planned filings exist already, with no service, as an import leaves it.
    await setupServiceDeadlines(ctx, { serviceId: service.id, expected: seen(first) });
    const target = await db.deadlineOccurrence.findFirstOrThrow({ where: { clientServiceId: service.id }, orderBy: { operativeDueDate: "asc" }, include: { cycle: true } });
    const loose = await db.serviceCycle.create({
      data: {
        workspaceId: service.workspaceId, companyId: company.id, ownershipScope: "COMPANY", ruleId: catalog.rule.id, ruleVersionId: catalog.version.id,
        periodKey: "IMPORTED-" + target.cycle.periodKey, periodStart: target.cycle.periodStart, periodEnd: target.cycle.periodEnd, generationKey: "IMPORTED", origin: "RULE", evaluationHash: "x",
      },
    });
    const row = await db.deadlineOccurrence.create({
      data: {
        workspaceId: service.workspaceId, companyId: company.id, ownershipScope: "COMPANY", cycleId: loose.id, ruleVersionId: catalog.version.id, milestoneKey: target.milestoneKey,
        deadlineType: "STATUTORY", calculatedDueDate: target.calculatedDueDate, operativeDueDate: target.operativeDueDate, status: "OPEN", origin: "RULE",
      },
    });
    await db.deadlineOccurrence.deleteMany({ where: { clientServiceId: service.id } });
    await db.serviceCycle.deleteMany({ where: { clientServiceId: service.id } });

    const preview = await previewServiceDeadlineSetup(ctx, { serviceId: service.id });
    expect(preview.toLink).toBe(1);
    expect(preview.toAdd).toBe(first.toAdd - 1);
    const result = await setupServiceDeadlines(ctx, { serviceId: service.id, expected: seen(preview) });
    expect(result).toMatchObject({ linked: 1, created: preview.toAdd });
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: row.id } })).deliveryClientServiceId).toBe(service.id);
    expect(await previewServiceDeadlineSetup(ctx, { serviceId: service.id })).toMatchObject({ toAdd: 0, toLink: 0, canRun: false });
  });

  it("refuses a person without services:update, for both the preview and the setup, and writes nothing", async () => {
    const { ctx, service } = await fixture("setup-denied", NO_SERVICE_UPDATE);
    await expect(previewServiceDeadlineSetup(ctx, { serviceId: service.id })).rejects.toBeInstanceOf(PermissionError);
    await expect(setupServiceDeadlines(ctx, { serviceId: service.id, expected: NOTHING })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.clientServiceDeadlineRule.count({ where: { clientServiceId: service.id } })).toBe(0);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(0);
  });

  it("refuses an agent and a service that is not active", async () => {
    const { ctx, service } = await fixture("setup-guards");
    await expect(setupServiceDeadlines({ ...ctx, actor: "agent" }, { serviceId: service.id, expected: NOTHING })).rejects.toBeInstanceOf(PermissionError);
    await db.clientService.update({ where: { id: service.id }, data: { status: "PAUSED" } });
    await expect(previewServiceDeadlineSetup(ctx, { serviceId: service.id })).rejects.toBeInstanceOf(ConflictError);
    await expect(setupServiceDeadlines(ctx, { serviceId: service.id, expected: NOTHING })).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses a person without deadlines:create, for both the preview and the setup, and writes nothing", async () => {
    const { ctx, service } = await fixture("setup-no-create", NO_DEADLINE_CREATE);
    await expect(previewServiceDeadlineSetup(ctx, { serviceId: service.id })).rejects.toBeInstanceOf(PermissionError);
    await expect(setupServiceDeadlines(ctx, { serviceId: service.id, expected: NOTHING })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(0);
  });

  it("refuses an agent for the preview too", async () => {
    const { ctx, service } = await fixture("preview-agent");
    await expect(previewServiceDeadlineSetup({ ...ctx, actor: "agent" }, { serviceId: service.id })).rejects.toBeInstanceOf(PermissionError);
  });

  it("does not find a service of another workspace, for the preview or the setup", async () => {
    const mine = await fixture("setup-ws-a");
    const theirs = await fixture("setup-ws-b");
    await expect(previewServiceDeadlineSetup(mine.ctx, { serviceId: theirs.service.id })).rejects.toBeInstanceOf(NotFoundError);
    await expect(setupServiceDeadlines(mine.ctx, { serviceId: theirs.service.id, expected: NOTHING })).rejects.toBeInstanceOf(NotFoundError);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: theirs.service.id } })).toBe(0);
  });

  it("refuses with \"The plan changed - preview again\" when the counts differ from the preview, and applies nothing", async () => {
    const { ctx, service } = await fixture("setup-changed");
    const preview = await previewServiceDeadlineSetup(ctx, { serviceId: service.id });
    await expect(setupServiceDeadlines(ctx, { serviceId: service.id, expected: { ...seen(preview), toAdd: preview.toAdd + 1 } })).rejects.toThrow("The plan changed - preview again");
    await expect(setupServiceDeadlines(ctx, { serviceId: service.id, expected: { ...seen(preview), toLink: 1 } })).rejects.toBeInstanceOf(ConflictError);
    expect(await db.clientServiceDeadlineRule.count({ where: { clientServiceId: service.id } })).toBe(0);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(0);
    await expect(setupServiceDeadlines(ctx, { serviceId: service.id, expected: seen(preview) })).resolves.toMatchObject({ created: preview.toAdd });
  });

  it("says why when the service type has no deadline rules", async () => {
    const { ctx, service, catalog } = await fixture("setup-norules");
    await db.serviceVariantDeadlineRule.deleteMany({ where: { serviceVariantId: catalog.variant.id } });
    const preview = await previewServiceDeadlineSetup(ctx, { serviceId: service.id });
    expect(preview).toMatchObject({ rulesToAttach: 0, toAdd: 0, canRun: false });
    expect(preview.notes[0]).toContain("no deadline rules");
  });
});

describe("setServiceOwner and the Edit service save", () => {
  it("sets and clears the client's owner, with an audit entry, and the No owner warning source follows", async () => {
    const { ctx, ws, role, service, company } = await fixture("owner-set");
    const member = await makeUser({ name: "Arun Nair" });
    await makeMembership(member.id, ws.id, role.id);
    await setServiceOwner(ctx, { clientServiceId: service.id, ownerUserId: member.id });
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).ownerUserId).toBe(member.id);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, resourceId: company.id, action: "COMPANY_OWNER_CHANGED" } });
    expect(audit.after).toMatchObject({ ownerUserId: member.id });
    await setServiceOwner(ctx, { clientServiceId: service.id, ownerUserId: null });
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).ownerUserId).toBeNull();
  });

  it("refuses someone who is not a member, and a person without services:update", async () => {
    const { ctx, service, company } = await fixture("owner-refused");
    const outsider = await makeUser({ name: "Outside Person" });
    await expect(setServiceOwner(ctx, { clientServiceId: service.id, ownerUserId: outsider.id })).rejects.toBeInstanceOf(ValidationError);
    const denied = await fixture("owner-denied", NO_SERVICE_UPDATE);
    await expect(setServiceOwner(denied.ctx, { clientServiceId: denied.service.id, ownerUserId: denied.user.id })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).ownerUserId).toBeNull();
  });

  it("refuses services:update alone: changing the client's owner also needs companies:update", async () => {
    const { ctx, service, company, user } = await fixture("owner-no-company", NO_COMPANY_UPDATE);
    await expect(setServiceOwner(ctx, { clientServiceId: service.id, ownerUserId: user.id })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).ownerUserId).toBeNull();
  });

  it("saves the status first: a failed status saves no owner, and a failed owner says the status was saved", async () => {
    const { ctx, ws, role, service, company } = await fixture("owner-order");
    state.ctx = ctx;
    const member = await makeUser({ name: "Arun Nair" });
    await makeMembership(member.id, ws.id, role.id);
    const form = (values: Record<string, string>) => {
      const data = new FormData();
      for (const [name, value] of Object.entries({ clientServiceId: service.id, current: "ACTIVE", currentOwner: "", ...values })) data.set(name, value);
      return data;
    };
    // Status refused (ending needs a real date): the owner stays as it was.
    const failed = await changeServiceStatusAction(null, form({ status: "ENDED", endDate: "not a date", owner: member.id }));
    expect(failed?.ok).toBe(false);
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).ownerUserId).toBeNull();
    expect((await db.clientService.findUniqueOrThrow({ where: { id: service.id } })).status).toBe("ACTIVE");
    // Owner refused after the status was saved: the message says which part was saved.
    const outsider = await makeUser({ name: "Outside Person" });
    const partial = await changeServiceStatusAction(null, form({ status: "PAUSED", owner: outsider.id }));
    expect(partial).toMatchObject({ ok: false });
    expect(partial && !partial.ok && partial.error).toContain("The status was saved, but the owner was not.");
    expect((await db.clientService.findUniqueOrThrow({ where: { id: service.id } })).status).toBe("PAUSED");
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).ownerUserId).toBeNull();
    // Both fine: both saved.
    expect(await changeServiceStatusAction(null, form({ current: "PAUSED", status: "ACTIVE", owner: member.id }))).toEqual({ ok: true });
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).ownerUserId).toBe(member.id);
  });

  it("refuses Ended without an end date beside the end date field, before anything is saved", async () => {
    const data = new FormData();
    for (const [name, value] of Object.entries({ clientServiceId: "s1", current: "ACTIVE", status: "ENDED", endDate: "" })) data.set(name, value);
    expect(await changeServiceStatusAction(null, data)).toEqual({ ok: false, error: "Enter the end date to end this service.", fieldErrors: { endDate: ["Enter the end date to end this service."] } });
  });
});
