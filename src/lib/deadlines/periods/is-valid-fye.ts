// True when month (1-12) and day (1-31) are whole numbers: the shape of a usable financial year end.
export function isValidFye(month: unknown, day: unknown): boolean {
  return typeof month === "number" && Number.isInteger(month) && month >= 1 && month <= 12
    && typeof day === "number" && Number.isInteger(day) && day >= 1 && day <= 31;
}
