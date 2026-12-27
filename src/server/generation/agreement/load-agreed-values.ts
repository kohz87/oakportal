import type { Ctx } from "@/lib/ctx/types";
import type { AgreedValue } from "@/lib/live-doc/agreed-value";
import { dateInsteadText } from "@/lib/live-doc/date-instead-text";
import { EFFECTIVE_DATE_KEY, EFFECTIVE_SAYS_KEY } from "@/lib/templates/agreement/is-signing-words";
import type { EffectiveDateSaid } from "@/lib/templates/agreement/say-effective-date";
import { withChosenAgreement } from "./with-chosen-agreement";

// What the agreement chosen for a document gives by itself, by field: its dates and its term, whatever was typed instead of them. Nothing without an agreement.
export async function loadAgreedValues(ctx: Ctx, agreementId: string | null): Promise<Record<string, AgreedValue>> {
  const { [EFFECTIVE_SAYS_KEY]: said = "", ...values } = await withChosenAgreement(ctx, {}, agreementId);
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => {
      const isDate = key === EFFECTIVE_DATE_KEY;
      return [key, { value, sourceNote: isDate && said ? said : null, text: dateInsteadText({ value, says: isDate ? (said as EffectiveDateSaid["says"]) : "" }), forWords: isDate && said === "" }];
    }),
  );
}
