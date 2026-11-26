// One scheduled (prepaid) occurrence the current fee lines call for; the identity is the line, the generation key and the period.
export type ExpectedOccurrence = {
  feeLineId: string;
  generationKey: string;
  billingPeriodKey: string;
  calculatedExpectedDate: Date;
};

export function expectedOccurrenceKey(entry: { feeLineId: string; generationKey: string; billingPeriodKey: string }): string {
  return entry.feeLineId + "|" + entry.generationKey + "|" + entry.billingPeriodKey;
}
