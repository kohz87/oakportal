// The summary line for a set of field errors: "3 fields need attention" when two or more fields are wrong, the generic
// line otherwise (a single wrong field shows its own message, so forms drop the generic line). It is never the field
// messages joined, so a form that lists the messages itself does not say anything twice.
export function summariseFieldErrors(fieldErrors: Record<string, string[]>): string {
  const wrong = Object.values(fieldErrors).filter((messages) => messages.length > 0).length;
  return wrong >= 2 ? wrong + " fields need attention" : "Some fields are invalid";
}
