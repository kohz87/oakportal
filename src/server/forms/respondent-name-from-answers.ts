import type { FormField } from "@/generated/prisma/client";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { isBlankAnswer } from "./is-blank-answer";
import { canNameRespondent } from "./can-name-respondent";
import { readOptionsColumn } from "@/server/forms/read-options-column";
import { readRepeatSections } from "./repeat/read-repeat-sections";
import { answerCellText } from "./responses/answer-cell-text";

const MAX_NAME_LENGTH = 200;
// A company's name or a picked choice is not part of the words beside it, so it is set apart.
const CHOICE_TYPES = new Set<string>(["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"]);
const COMPANY_TARGETS = new Set<string>(["company.name", "contact.corporateName"]);

// The name of a response from the chosen questions. The answers come in form order (not the order chosen), blank ones are skipped,
// each text is put on one line and masked like any ID number. Texts are joined with a space (a given and a family name read as one
// name), and with " · " where either side is a company-name question or a choice; only then is the result cut at 200 characters
// (cutting first could leave most of an ID number unmasked). Null when no chosen question holds an answer that may name the person.
// The answers must be the whole response, not one page of it. allDots joins every text with " · ", as names were once stored.
export function respondentNameFromAnswers(fields: readonly FormField[], answers: Record<string, unknown>, keys: readonly string[], allDots = false): string | null {
  const chosen = new Set(keys);
  const inSection = new Set(readRepeatSections(fields).flatMap((section) => section.fields.map((member) => member.key)));
  let joined = "";
  let apartBefore = false;
  for (const field of fields) {
    if (!chosen.has(field.key) || !canNameRespondent(field, inSection.has(field.key))) continue;
    const value = answers[field.key];
    if (isBlankAnswer(value)) continue;
    const text = answerCellText(field, value, fields, new Map(), Number.MAX_SAFE_INTEGER, answers).replace(/\s+/g, " ").trim();
    if (text === "") continue;
    const apart = field.type === "COMPANY_NAME_CHECK" || CHOICE_TYPES.has(field.type) || COMPANY_TARGETS.has(readOptionsColumn(field.options).mapTo ?? "");
    if (joined !== "") joined += allDots || apart || apartBefore ? " · " : " ";
    joined += maskIdText(text);
    apartBefore = apart;
  }
  // Cut by whole characters: half of an emoji would be stored as something else than what is worked out again next time.
  const name = Array.from(joined).slice(0, MAX_NAME_LENGTH).join("").trim();
  return name === "" ? null : name;
}
