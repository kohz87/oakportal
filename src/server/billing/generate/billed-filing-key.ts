// One filing as billing counts it: a company's trigger ("SG_FORM_C_FILED") for one year of assessment ("YA2026").
export function billedFilingKey(companyId: string, trigger: string | null, billingPeriodKey: string): string {
  return companyId + "|" + trigger + "|" + billingPeriodKey;
}
