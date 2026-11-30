import { assertNoSensitiveText } from "./assert-no-sensitive-text";
import { clipText } from "./clip-text";
import { SCORE_BODY_KINDS } from "./trigger-body-kinds";
import type { ScoreTriggerKindName } from "./trigger-kinds";

export interface TriggerPayload {
  /** Short, human reference, such as a company name. Never an internal id or an ID number. */
  ref: string;
  title: string;
  /** The id of the record the call is about (company, envelope, intake item or task). Report-back tools take it as their record id. */
  recordId?: string;
  /** Absolute link back into Oakportal, when the server knows its public address. */
  link?: string;
  details?: string[];
}

export const TRIGGER_LIMITS = { ref: 120, title: 200, link: 500, recordId: 64, detail: 500, details: 40 } as const;

// Builds the raw JSON body for a Score trigger. Only kind, ref, title, recordId, link and details are sent; kind is a fixed word from the trigger kind; each text is checked for
// ID numbers and secrets and cut to its limit. The caller signs and sends exactly this string.
export function buildTriggerBody(payload: TriggerPayload, kind: ScoreTriggerKindName): string {
  const ref = clipText(payload.ref, TRIGGER_LIMITS.ref);
  const title = clipText(payload.title, TRIGGER_LIMITS.title);
  const link = payload.link ? clipText(payload.link, TRIGGER_LIMITS.link) : undefined;
  const details = (payload.details ?? [])
    .slice(0, TRIGGER_LIMITS.details)
    .map((line) => clipText(line, TRIGGER_LIMITS.detail))
    .filter((line) => line !== "");
  const recordId = payload.recordId ? clipText(payload.recordId, TRIGGER_LIMITS.recordId) : undefined;
  for (const text of [ref, title, link ?? "", ...details]) assertNoSensitiveText(text);
  // recordId is a generated id, never person-written text, so it is exempt from the ID-number check only (a random id can
  // match the pattern by chance). Every other field keeps both checks.
  if (recordId) assertNoSensitiveText(recordId, undefined, { skipIdNumber: true });
  return JSON.stringify({ kind: SCORE_BODY_KINDS[kind], ref, title, ...(recordId ? { recordId } : {}), ...(link ? { link } : {}), details });
}
