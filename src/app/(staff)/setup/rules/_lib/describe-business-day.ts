const LABELS: Record<string, string> = {
  PREVIOUS: "Previous business day",
  NEXT: "Next business day",
};

// The "Business-day adjustment" line of a rule (mockup: "None; a month end stays a month end"). Milestones that move a
// weekend or holiday date name how; when none does, the date stays as it is.
export function describeBusinessDay(milestones: readonly { businessDayAdjustment: string }[]): string {
  const moving = [...new Set(milestones.map((milestone) => LABELS[milestone.businessDayAdjustment]).filter((label): label is string => label !== undefined))];
  return moving.length > 0 ? moving.join(", ") : "None; a month end stays a month end";
}
