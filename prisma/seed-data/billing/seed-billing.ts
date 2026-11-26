import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { reconcileBillingCoverage } from "../../../src/server/billing/coverage/reconcile-billing-coverage";
import { seedFeeLines } from "./seed-fee-lines";
import { seedFeeTemplates } from "./seed-fee-templates";
import { seedBillingOccurrences } from "./seed-billing-occurrences";

// The billing sample: default fees, fee lines for the seeded services (one service left without), 2025-2026
// occurrences with some billed and one waived, and the coverage issues. Run after the client services and the catalog.
// ctx is a system ctx built with SEED_BILLING_GRANTS.
export async function seedBilling(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<void> {
  await seedFeeTemplates(db, workspaceId, ctx);
  await seedFeeLines(db, workspaceId, ctx);
  await seedBillingOccurrences(ctx);
  await reconcileBillingCoverage(ctx);
}
