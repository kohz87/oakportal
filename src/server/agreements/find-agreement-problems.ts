// What still stops an agreement being sent or activated: a required service field left blank, or a fee left at zero (unless marked included or tiered).
// Pure: the caller loads the rows. Returns human-readable lines, empty when the agreement is complete.
export type ProblemItem = {
  serviceName: string;
  requiredFields: { key: string; label?: string }[];
  fieldValues: Record<string, string>;
  feeLines: { description: string; companyName: string; amountCents: number; isIncluded?: boolean; hasTiers?: boolean }[];
};

export function findAgreementProblems(items: readonly ProblemItem[]): string[] {
  const problems: string[] = [];
  for (const item of items) {
    for (const field of item.requiredFields) {
      if (!item.fieldValues[field.key]?.trim()) {
        problems.push(item.serviceName + ": enter " + (field.label ?? field.key) + ".");
      }
    }
    for (const fee of item.feeLines) {
      // Zero is fine when the fee is explicitly included at no charge or priced by tiers.
      if (fee.amountCents <= 0 && !fee.isIncluded && !fee.hasTiers) {
        problems.push(item.serviceName + ": set the amount for " + fee.description + " (" + fee.companyName + ").");
      }
    }
  }
  return problems;
}
