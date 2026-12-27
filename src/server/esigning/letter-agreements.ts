import { isRecord } from "@/lib/db/is-record";

// The agreements that letters in an envelope go out for, by the letter's document (noteLetterAgreement).
export function letterAgreements(metadata: unknown): Record<string, unknown> {
  const noted = isRecord(metadata) ? metadata.letterAgreements : null;
  return isRecord(noted) ? noted : {};
}
