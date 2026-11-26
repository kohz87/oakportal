import type { AgreementItemInput } from "./schemas";

// The editable columns of one draft item (dates are UTC midnight, the @db.Date convention).
export function itemScalarData(input: AgreementItemInput, displayOrder: number) {
  return {
    startDate: new Date(input.startDate + "T00:00:00.000Z"),
    endDate: input.endDate ? new Date(input.endDate + "T00:00:00.000Z") : null,
    fieldValues: input.fieldValues,
    displayOrder,
  };
}
