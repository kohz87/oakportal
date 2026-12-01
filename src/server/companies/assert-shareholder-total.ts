import { shareholdingTotalMessage } from "@/lib/companies/shareholding-total-message";
import { percentToHundredths } from "@/lib/companies/percent-to-hundredths";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";

// Refuses a save that would take the percentages of a company's current shareholders past 100 %. Run inside the
// transaction after the row is written, so throwing undoes the save. Saves for one company are serialised. Former holders do not count.
export async function assertShareholderTotal(tx: ScopedTx, companyId: string, savedRowId: string) {
  // One save at a time per company until the transaction ends, so two saves at once cannot each pass the check and
  // together go past 100 %. The lock is taken after the row is written; the read below then sees the other save's row.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"shareholders:" + companyId}))`;
  const rows = await tx.companyShareholder.findMany({
    where: { companyId, isCurrent: true },
    select: { id: true, percentageHeld: true },
  });
  const saved = rows.find((row) => row.id === savedRowId);
  if (!saved) return;
  const savedHundredths = percentToHundredths(saved.percentageHeld);
  const total = rows.reduce((sum, row) => sum + percentToHundredths(row.percentageHeld), 0);
  const message = shareholdingTotalMessage((total - savedHundredths) / 100, savedHundredths / 100);
  if (message) throw new ValidationError(message, { percentageHeld: [message] });
}
