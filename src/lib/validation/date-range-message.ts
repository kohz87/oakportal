// "To" may not be earlier than "From". Both are "YYYY-MM-DD" day keys; a missing or blank end is fine.
export function dateRangeMessage(from: string | null | undefined, to: string | null | undefined): string | null {
  if (!from || !to) return null;
  return to < from ? "The To date can't be before the From date." : null;
}
