import { readTimeZoneAnswer } from "@/lib/forms/checks/read-time-zone-answer";
import { readInputType } from "@/lib/forms/input-type";
import { buildIdNumberValue } from "./build-id-number-value";
import type { AnswerField, ValidatedAnswers } from "./answer-types";

// The answers as stored on the submission. ID numbers are stored as { masked, encrypted }, never in clear. A time with its zone
// is stored as { time: "14:30", timezone: "Asia/Singapore" }, the shape the old product used.
// An ID number inside a repeating section is a list with a slot per entry: each typed slot is encrypted, a blank one stays
// blank and one already stored ({ masked, encrypted } or the cleared marker) is kept as it is.
export function encodeAnswers(fields: readonly AnswerField[], values: ValidatedAnswers): Record<string, unknown> {
  const stored: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.key];
    if (value === undefined || value === null) continue;
    if (field.isIdNumber && Array.isArray(value)) {
      stored[field.key] = (value as unknown[]).map((slot) => (typeof slot === "string" && slot.trim() !== "" ? buildIdNumberValue(slot) : slot));
      continue;
    }
    if (field.isIdNumber && typeof value === "string") stored[field.key] = buildIdNumberValue(value);
    else if (field.type === "SHORT_TEXT" && readInputType(field.inputType) === "time_timezone" && typeof value === "string") {
      const { time, zone } = readTimeZoneAnswer(value);
      stored[field.key] = { time, timezone: zone };
    } else stored[field.key] = value;
  }
  return stored;
}
