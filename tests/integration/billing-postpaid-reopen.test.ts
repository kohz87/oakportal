// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { POSTPAID_GENERATION_PREFIX } from "@/server/billing/billing-constants";
import { setBillingDisposition } from "@/server/billing/fee-lines/set-billing-disposition";
import { generateBillingOccurrences } from "@/server/billing/generate/generate-billing-occurrences";
import { makeUser } from "./helpers/make-user";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const GRANTS = ["billing:read", "billing:create", "billing:update", "billing:delete"];
const WINDOW = { from: "2025-01-01", to: "2030-12-31" };

let workspaceId = "";
let ctx: Ctx;
let variantId = "";
let personId = "";

beforeAll(async () => {
  personId = (await makeUser()).id;
  workspaceId = (await createTestWorkspace(db, "postreopen")).workspaceId;
  ctx = makeSystemCtx(workspaceId, "Postpaid reopen test", GRANTS);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Tax" } });
  variantId = (await db.serviceVariant.create({ data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual", serviceCadence: "ANNUALLY" } })).id;
});
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
  if (personId) await db.user.delete({ where: { id: personId } });
});

async function makePostpaid() {
  const suffix = uniqueSuffix();
  const company = await db.company.create({ data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Kopi Lane Holdings " + suffix } });
  const service = await db.clientService.create({
    data: { workspaceId, companyId: company.id, serviceVariantId: variantId, familyName: "Tax", serviceName: "Tax filing", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2028-01-01"), status: "ACTIVE", billingDisposition: "CONFIGURED" },
  });
  const line = await db.clientServiceFeeLine.create({
    data: { workspaceId, clientServiceId: service.id, description: "Tax fee", billingFrequency: "ANNUALLY", billingTiming: "POSTPAID", postpaidTrigger: "SG_ECI_FILED", displayOrder: 0, amountCents: BigInt(150000) } as never,
  });
  const occ = await db.billingOccurrence.create({
    data: {
      workspaceId, companyId: company.id, clientServiceId: service.id, feeLineId: line.id, billingPeriodKey: "YA2029", scheduleEntryKey: "postpaid",
      generationKey: POSTPAID_GENERATION_PREFIX + line.id, calculatedExpectedDate: dayKeyToDbDate("2029-06-01"), operativeExpectedDate: dayKeyToDbDate("2029-06-01"),
      baseAmountCents: BigInt(150000), baseCurrency: "SGD", operativeAmountCents: BigInt(150000), operativeCurrency: "SGD", status: "OPEN",
    } as never,
  });
  return { service, line, occ };
}
const statusOf = async (id: string) => (await db.billingOccurrence.findUniqueOrThrow({ where: { id } })).status;

describe("postpaid rows and a fee line that comes back", () => {
  it("reopens a generator-cancelled row when the line is active again", async () => {
    const { line, occ } = await makePostpaid();
    await db.clientServiceFeeLine.update({ where: { id: line.id }, data: { isActive: false } });
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await statusOf(occ.id)).toBe("CANCELLED");
    await db.clientServiceFeeLine.update({ where: { id: line.id }, data: { isActive: true } });
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await statusOf(occ.id)).toBe("OPEN");
  });

  it("never reopens a row a person cancelled", async () => {
    const { line, occ } = await makePostpaid();
    await db.billingOccurrence.update({ where: { id: occ.id }, data: { status: "CANCELLED", cancelledAt: new Date(), cancelledById: personId, cancellationReason: "No longer billable: the fee line or service ended" } });
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await statusOf(occ.id)).toBe("CANCELLED");
    expect(line.id).toBeTruthy();
  });
});

describe("billing not required and open postpaid rows", () => {
  it("cancels future postpaid rows and reopens them on Review again", async () => {
    const { service, occ } = await makePostpaid();
    await setBillingDisposition(ctx, { clientServiceId: service.id, disposition: "NOT_REQUIRED", reason: "Covered by the retainer" });
    const cancelled = await db.billingOccurrence.findUniqueOrThrow({ where: { id: occ.id } });
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.cancelledById).toBeNull();
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await statusOf(occ.id)).toBe("CANCELLED");
    await setBillingDisposition(ctx, { clientServiceId: service.id, disposition: "REVIEW_AGAIN" });
    expect(await statusOf(occ.id)).toBe("OPEN");
  });
});
