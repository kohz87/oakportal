import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { EFFECTIVE_DATE_KEY, EFFECTIVE_SAYS_KEY } from "@/lib/templates/agreement/is-signing-words";
import { sayEffectiveDate } from "@/lib/templates/agreement/say-effective-date";
import { agreementFieldValues } from "@/lib/templates/oak-doc/agreement-field-values";
import { agreementMasterValues } from "@/server/agreements/agreement-master-values";
import { agreementDateTexts } from "./agreement-date-texts";

// The typed values of a document with the dates and term of the agreement it is made for, so that nobody is asked what the agreement says. What was typed instead stays; which effective date
// it gets, and from whom, say-effective-date.ts tells.
export async function withChosenAgreement(ctx: Ctx, master: Readonly<Record<string, string>>, agreementId: string | null): Promise<Record<string, string>> {
  const row = agreementId ? await getScopedDb(ctx).serviceAgreement.findFirst({ where: { id: agreementId }, select: { agreementDate: true, effectiveDate: true, activatedAt: true, termMonths: true } }) : null;
  if (!row) return { ...master };
  const values = agreementFieldValues(agreementMasterValues({ agreementDate: row.agreementDate.toISOString().slice(0, 10), effectiveDate: null, termMonths: row.termMonths }));
  const { value, says } = sayEffectiveDate({ typed: master[EFFECTIVE_DATE_KEY] ?? "", ...agreementDateTexts(row) });
  return { ...master, ...Object.fromEntries(Object.entries(values).filter(([key]) => !master[key]?.trim())), [EFFECTIVE_DATE_KEY]: value, [EFFECTIVE_SAYS_KEY]: says };
}
