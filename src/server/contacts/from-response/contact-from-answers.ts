import type { FormField } from "@/generated/prisma/client";
import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { readInputType } from "@/lib/forms/input-type";
import type { MappingTarget } from "@/server/forms/mapping-targets";
import { readFieldMapping } from "@/server/forms/read-field-mapping";
import { countryOfAnswer } from "./country-of-answer";
import type { ResponseContact } from "./response-contact";

const PHONE_LABEL = /\b(phone|mobile|handphone|contact (no|number))\b/i;
const ID_TYPES = ["NRIC", "FIN", "PASSPORT", "UEN", "OTHER"];

type Question = Pick<FormField, "key" | "type" | "label" | "inputType" | "options">;
type Found = Omit<ResponseContact, "responseId" | "from" | "formTitle" | "submittedAt">;

// The details of a contact in the answers of a form: by what each question fills in ("Record field" in the form's settings), and the phone by its question, as the email is found
// when a form is sent. idNumber: the ID number in clear, only to tell its type by. What the page has no choice for is named, never guessed.
export function contactFromAnswers(input: { fields: readonly Question[]; answers: Record<string, unknown>; respondentName: string | null; respondentEmail: string | null; idNumber: string | null }): Found {
  const text = (key: string) => (typeof input.answers[key] === "string" ? (input.answers[key] as string).trim() : "");
  const answer = (target: MappingTarget) => input.fields.filter((field) => readFieldMapping(field) === target).map((field) => text(field.key)).find((value) => value !== "") ?? "";
  const notTaken: string[] = [];
  const corporateName = answer("contact.corporateName");
  const personName = answer("contact.fullName") || [answer("contact.firstName"), answer("contact.lastName")].filter(Boolean).join(" ");
  const kind = answer("contact.contactType");
  const corporate = kind ? /corporate|company|organisation|organization/i.test(kind) : corporateName !== "" && personName === "";
  // A response with no question for a person's name goes by the company's, which is no contact.
  const sender = input.respondentName?.trim() ?? "";
  const fullName = corporate ? corporateName || personName || sender : personName || (sender === answer("company.name") ? "" : sender);
  const countryAnswer = answer("contact.nationality");
  const nationality = countryAnswer ? countryOfAnswer(countryAnswer) : "";
  if (nationality === null) notTaken.push("Nationality: " + countryAnswer);
  const uen = corporate ? answer("contact.corporateUen") : "";
  const typeAnswer = answer("contact.identificationType").toUpperCase();
  const typed = ID_TYPES.find((type) => new RegExp("\\b" + type + "\\b").test(typeAnswer)) ?? (input.idNumber ? checkNricFin(input.idNumber) : null);
  const stored = input.fields.filter((field) => readFieldMapping(field) === "contact.idNumber").map((field) => input.answers[field.key] as { masked?: unknown } | null | undefined).find((value) => typeof value?.masked === "string");
  if (stored && !input.idNumber && !uen) notTaken.push("ID number: it could not be read");
  const born = answer("contact.dateOfBirth");
  const isDay = /^\d{4}-\d{2}-\d{2}$/.test(born) && !Number.isNaN(Date.parse(born));
  if (born && !isDay && !corporate) notTaken.push("Date of birth: " + born);
  const gender = (["MALE", "FEMALE", "OTHER"] as const).find((one) => one === answer("contact.gender").toUpperCase());
  const phone = input.fields.find((field) => field.type === "SHORT_TEXT" && (readInputType(field.inputType) === "phone" || PHONE_LABEL.test(field.label ?? "")) && text(field.key) !== "");
  return {
    contactType: corporate ? "CORPORATE" : "INDIVIDUAL",
    fullName,
    nationality: nationality ?? "",
    identificationType: uen ? "UEN" : (typed ?? ""),
    idNumberMasked: uen || !stored || !input.idNumber ? "" : String(stored.masked),
    uen,
    email: input.respondentEmail?.trim() ?? "",
    phone: phone ? text(phone.key) : "",
    extras: {
      ...(answer("contact.alias") ? { alias: answer("contact.alias").slice(0, 200) } : {}),
      ...(gender && !corporate ? { gender } : {}),
      ...(isDay && !corporate ? { dateOfBirth: born } : {}),
      ...(answer("contact.fullAddress") ? { fullAddress: answer("contact.fullAddress").slice(0, 500) } : {}),
    },
    notTaken,
  };
}
