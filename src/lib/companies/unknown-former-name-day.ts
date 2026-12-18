// A former-name row needs two dates. A name known only by its words (the company's own former-name column, with no date) is kept as
// a row whose start and end are both this day, so no real date is invented; the Former names card then says "date not recorded".
export const UNKNOWN_FORMER_NAME_DAY = "1900-01-01";

export function isUnknownFormerNameDay(value: Date | string | null | undefined): boolean {
  if (!value) return false;
  return (typeof value === "string" ? value : value.toISOString()).slice(0, 10) === UNKNOWN_FORMER_NAME_DAY;
}
