// The key that ties a FORM_DRAFT_REMINDER_FAILED audit row to the reservation row it belongs to; undefined for a row without one.
export function reservationKeyOf(after: unknown): string | undefined {
  const key = typeof after === "object" && after !== null ? (after as { reservationKey?: unknown }).reservationKey : undefined;
  return typeof key === "string" ? key : undefined;
}
