// The earliest of one or more dates.
export function earliestDate(dates: Date[]): Date {
  return dates.reduce((min, date) => (date.getTime() < min.getTime() ? date : min));
}
