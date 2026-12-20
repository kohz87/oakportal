// Whether the form takes responses, and when it closes. acceptingResponses is true unless stored as false. closesAt is an
// ISO text read as a Date; anything else, or a text that is not a date, gives null. Whether the form is open now is
// worked out elsewhere.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";

const NO_LIMIT = Number.POSITIVE_INFINITY;

export function readAccessSettings(s: unknown): { acceptingResponses: boolean; closesAt: Date | null } {
  const record = asJsonRecord(s);
  const text = readText(record.closesAt, NO_LIMIT);
  const closes = text === null ? null : new Date(text);
  return {
    acceptingResponses: typeof record.acceptingResponses === "boolean" ? record.acceptingResponses : true,
    closesAt: closes !== null && !Number.isNaN(closes.getTime()) ? closes : null,
  };
}
