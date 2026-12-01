export const SENT_AT_MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;

// The moment a sent-at text names; text with no offset of its own is Singapore time. Invalid Date when it is not a real moment.
export function sentAtDate(text: string): Date {
  return new Date(/(Z|[+-]\d{2}:\d{2})$/.test(text) ? text : text + "+08:00");
}
