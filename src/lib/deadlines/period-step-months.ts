import type { RecurrenceDefinition } from "./recurrence-schema";

// Months between the starts of consecutive cycles. ONE_TIME has no step.
export function periodStepMonths(recurrence: RecurrenceDefinition): number {
  switch (recurrence.kind) {
    case "MONTHLY": return recurrence.interval ?? 1;
    case "QUARTERLY": return (recurrence.interval ?? 1) * 3;
    case "SEMI_ANNUALLY": return (recurrence.interval ?? 1) * 6;
    case "ANNUALLY": return (recurrence.interval ?? 1) * 12;
    case "CUSTOM": return recurrence.interval;
    case "ONE_TIME": return 0;
  }
}
