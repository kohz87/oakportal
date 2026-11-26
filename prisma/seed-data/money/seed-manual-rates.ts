import type { PrismaClient } from "../../../src/generated/prisma/client";
import { dayKeyToDbDate } from "../../../src/lib/deadlines/day-key-to-db-date";
import { inverseRateScaled } from "../../../src/server/fx/inverse-rate-scaled";
import { rateTextToScaled } from "../../../src/server/fx/rate-text-to-scaled";
import { scaledToRateText } from "../../../src/server/fx/scaled-to-rate-text";
import { MANUAL_RATE_SEEDS } from "./manual-rate-seeds";

// Writes the sample manual rates for one workspace. Idempotent on currency, day and type.
export async function seedManualRates(db: PrismaClient, workspaceId: string): Promise<void> {
  for (const seed of MANUAL_RATE_SEEDS) {
    const rateDate = dayKeyToDbDate(seed.rateDayKey);
    const scaled = rateTextToScaled(seed.rate);
    const values = {
      rate: seed.rate,
      inverseRate: scaledToRateText(inverseRateScaled(scaled)),
      isManualOverride: true,
      manualReason: "Sample rate for demo data",
    };
    await db.exchangeRate.upsert({
      where: {
        workspaceId_sourceCurrency_targetCurrency_rateDate_rateType: {
          workspaceId,
          sourceCurrency: seed.sourceCurrency,
          targetCurrency: "SGD",
          rateDate,
          rateType: "MANUAL_RATE",
        },
      },
      create: { workspaceId, sourceCurrency: seed.sourceCurrency, targetCurrency: "SGD", rateDate, rateType: "MANUAL_RATE", ...values },
      update: values,
    });
  }
}
