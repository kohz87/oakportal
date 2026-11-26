import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { reconcileBillingCoverage } from "@/server/billing/coverage/reconcile-billing-coverage";
import { listBillingCoverage } from "@/server/billing/coverage/list-billing-coverage";
import { listBillingOccurrences } from "@/server/billing/list/list-billing-occurrences";
import { SEED_BILLING_GRANTS } from "../../prisma/seed-data/billing/seed-billing-grants";
import { seedBilling } from "../../prisma/seed-data/billing/seed-billing";
import { ASSIGNMENT_SEEDS } from "../../prisma/seed-data/work/client-service-seed-data";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

let workspaceId = "";
let ctx: Ctx;

// The catalog variants and the services the seed attaches, built with the raw client as the seed would find them.
beforeAll(async () => {
  const created = await createTestWorkspace(db, "billing-seed");
  workspaceId = created.workspaceId;
  ctx = makeSystemCtx(workspaceId, "Seed", SEED_BILLING_GRANTS);
  const suffix = uniqueSuffix();
  const codes = ["CORPORATE_SECRETARIAL_SERVICES", "CORPORATE_TAX", "PAYROLL_MONTHLY"];
  const variantIds = new Map<string, string>();
  for (const code of codes) {
    const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + code + suffix, name: "Family " + code } });
    const variant = await db.serviceVariant.create({
      data: { workspaceId, familyId: family.id, code, name: "Variant " + code, serviceCadence: "ANNUALLY" },
    });
    variantIds.set(code, variant.id);
  }
  const companyIds = new Map<string, string>();
  for (const seed of ASSIGNMENT_SEEDS) {
    if (!companyIds.has(seed.uen)) {
      const company = await db.company.create({ data: { workspaceId, uen: seed.uen, name: "Sample client " + seed.uen } });
      companyIds.set(seed.uen, company.id);
    }
    await db.clientService.create({
      data: {
        workspaceId,
        companyId: companyIds.get(seed.uen)!,
        serviceVariantId: variantIds.get(seed.variant)!,
        familyName: "Family " + seed.variant,
        serviceName: "Service " + seed.variant,
        serviceCadence: "ANNUALLY",
        startDate: dayKeyToDbDate(seed.start),
        status: seed.status ?? "ACTIVE",
        endDate: seed.endDate ? dayKeyToDbDate(seed.endDate) : null,
      },
    });
  }
});

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe("billing sample data", () => {
  it("seeds templates, fee lines, 2025-2026 occurrences with some billed and one waived, and the banner", async () => {
    await seedBilling(db, workspaceId, ctx);
    const all = await listBillingOccurrences(ctx, { tab: "all" }, { limit: 5000 });
    expect(all.counts.all).toBeGreaterThan(0);
    expect(all.counts.billed).toBeGreaterThan(0);
    expect(all.counts.waived).toBe(1);
    const years = new Set(all.items.map((item) => item.expectedDate.slice(0, 4)));
    expect([...years].every((year) => year === "2025" || year === "2026")).toBe(true);

    const banner = await listBillingCoverage(ctx);
    expect(banner.servicesWithoutSchedule).toBe(1);
    const again = await reconcileBillingCoverage(ctx);
    expect(again.opened).toBe(0);
  });
});
