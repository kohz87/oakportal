import { expressionUses } from "./expression-uses";
import type { ObligationBasis } from "./period-types";

// The obligation-period basis a rule's milestone date expressions require, or null for a rolling rule.
// Assessment-year dates imply YEAR_OF_ASSESSMENT; obligation-period sources imply FINANCIAL_PERIOD.
export function obligationBasisForExpressions(expressions: unknown[]): ObligationBasis | null {
  if (expressions.some((e) => expressionUses(e, (n) => n.kind === "FIXED_DATE_IN_ASSESSMENT_YEAR"))) {
    return "YEAR_OF_ASSESSMENT";
  }
  if (expressions.some((e) => expressionUses(e, (n) => n.kind === "OBLIGATION_PERIOD_END" || n.kind === "OBLIGATION_PERIOD_START"))) {
    return "FINANCIAL_PERIOD";
  }
  return null;
}
