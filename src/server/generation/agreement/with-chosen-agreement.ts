import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { agreementFieldValues } from "@/lib/templates/oak-doc/agreement-field-values";
import { agreementMasterValues } from "@/server/agreements/agreement-master-values";

// The typed values of a document with the dates and term of the agreement somebody chose for it, so that nobody is asked what the agreement says. What was typed instead stays. An
// engagement letter has those of its own agreement in its batch already.
export async function withChosenAgreement(ctx: Ctx, master: Readonly<Record<string, string>>, agreementId: string | null): Promise<Record<string, string>> {
  const row = agreementId ? await getScopedDb(ctx).serviceAgreement.findFirst({ where: { id: agreementId }, select: { agreementDate: true, effectiveDate: true, termMonths: true } }) : null;
  if (!row) return { ...master };
  const { agreementDate, effectiveDate, termMonths } = row;
  const values = agreementFieldValues(agreementMasterValues({ agreementDate: agreementDate.toISOString().slice(0, 10), effectiveDate: effectiveDate && effectiveDate.toISOString().slice(0, 10), termMonths }));
  return { ...master, ...Object.fromEntries(Object.entries(values).filter(([key]) => !master[key]?.trim())) };
}
