import type { FieldAnswerResult } from "@/server/forms/validate-field-answer";
import type { AnswerField } from "@/server/forms/answer-types";
import { matchStoredValue } from "@/server/forms/match-stored-value";
import { answerClipLimit } from "@/server/forms/public/answer-clip-limit";
import { clipAnswer } from "@/server/forms/public/clip-answer";
import { idReasonOfError } from "@/server/forms/id-reason-of-error";
import { WRONG_ID_MASK } from "./wrong-id-mask";
import { isClearedSlot } from "./is-cleared-slot";
import { isObjectRecord } from "./is-object-record";

export function draftSlotValue(field: AnswerField, raw: unknown, result: FieldAnswerResult, carried: unknown): unknown {
  if (field.isIdNumber) {
    if (typeof raw === "string") {
      // A blank box keeps the saved ID, and keeps an "asked again" marker (typed wrong, or dropped for an out-of-date page) only for a required
      // question: an optional one was asked once, so it may be left blank. (A page that was out of date re-marks its own dropped IDs when it is saved.)
      if (raw.trim() === "") return isObjectRecord(carried) && !(isClearedSlot(carried) && !field.isRequired) ? carried : "";
      if (result.error !== null) return { masked: WRONG_ID_MASK, cleared: true, reason: idReasonOfError(result.error) ?? "invalid" };
      return result.value ?? "";
    }
    if (isObjectRecord(raw)) return raw;
    return isObjectRecord(carried) ? carried : "";
  }

  if (field.type === "MULTIPLE_CHOICE") {
    if (result.error === null) return result.value ?? [];
    if (!Array.isArray(raw)) return [];
    // A pick with Other text or nested picks ({ value, detailText, children }) keeps its text when its choice is still on offer.
    return raw.flatMap((item): unknown[] => {
      if (typeof item === "string") return [matchStoredValue(item, field.choices) ?? []].flat();
      const own = isObjectRecord(item) && typeof item.value === "string" ? matchStoredValue(item.value, field.choices) : null;
      return own === null ? [] : [{ ...(item as Record<string, unknown>), value: own }];
    });
  }

  if (field.type === "SINGLE_CHOICE" || field.type === "DROPDOWN") {
    return result.error === null ? (result.value ?? "") : "";
  }

  if (result.error === null) return result.value ?? "";
  return typeof raw === "string" ? clipAnswer(raw, answerClipLimit(field)) : "";
}
