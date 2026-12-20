import { joinTimeZone } from "@/lib/forms/checks/join-time-zone";
import { readInputType } from "@/lib/forms/input-type";
import type { AnswerField } from "./answer-types";

// The typed text of an answer. A stored time ({ time, timezone }, as imported or as a draft keeps it) reads as its joined text.
export function answerTypedText(field: AnswerField, raw: unknown): string {
  if (typeof raw === "string") return raw.trim();
  if (field.type === "SHORT_TEXT" && readInputType(field.inputType) === "time_timezone" && typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
    const { time, timezone } = raw as Record<string, unknown>;
    return joinTimeZone(typeof time === "string" ? time : "", typeof timezone === "string" ? timezone : "");
  }
  return "";
}
