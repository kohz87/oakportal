// Whether an officer is in office on a day: the two dates decide. The appointment day counts, the cessation day does not (as when somebody is
// ended today). The stored isCurrent flag speaks only for a row without a cessation date, such as an imported former officer whose day of leaving
// nobody recorded. inOfficeWhere (src/server/companies/in-office-where.ts) is the same rule for a query. day is in the stored date-only form (sgToday()).
export function isInOffice(officer: { isCurrent: boolean; appointmentDate: Date | null; cessationDate: Date | null }, day: Date): boolean {
  if (officer.appointmentDate !== null && officer.appointmentDate > day) return false;
  return officer.cessationDate === null ? officer.isCurrent : officer.cessationDate > day;
}
