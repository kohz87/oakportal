import { asRecord } from "../as-record";

const PLAIN = ["kind", "vendorName", "documentNumber", "documentDate", "dueDate", "currency", "subtotal", "tax", "total"];
const LINE = ["description", "quantity", "unitPrice", "amount"];

// The keys of a financial correction that the reading's rows give in full (summarizeFinancialChanges). A value those rows cannot show,
// such as a number where text belongs or a line item with something more in it, is not among them, so it gets a row of its own.
export function saidPatchKeys(patch: Record<string, unknown>): Set<string> {
  const said = new Set(PLAIN.filter((key) => Object.hasOwn(patch, key) && (patch[key] === null || typeof patch[key] === "string")));
  const whole = (raw: unknown) => {
    const line = asRecord(raw);
    // The id only says which stored line it is.
    return line !== null && LINE.every((key) => typeof line[key] === "string") && Object.keys(line).every((key) => key === "id" || LINE.includes(key));
  };
  if (Array.isArray(patch.lines) && patch.lines.every(whole)) said.add("lines");
  return said;
}
