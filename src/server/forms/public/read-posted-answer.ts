// Reads the posted value of one text-like question (not a file, not a choice): the trimmed text, clipped to the answer length
// limit, with a split phone joined from its code and number, and a time joined with its zone. A non-string post reads as blank.
import { joinPhone } from "@/lib/forms/checks/join-phone";
import { joinTimeZone } from "@/lib/forms/checks/join-time-zone";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { readInputType } from "@/lib/forms/input-type";
import { parseTimeInput } from "@/lib/time/parse-time-input";
import { answerClipLimit } from "./answer-clip-limit";
import { answerInputName } from "./answer-input-name";
import { clipAnswer } from "./clip-answer";
import type { PublicFormField } from "./public-form-view";

export function readPostedAnswer(form: FormData, field: PublicFormField): unknown {
  const name = answerInputName(field.key);
  const raw = form.get(name);
  // A browser counts a line break as one character but posts it as two (CR LF): it is read as one, so a limit means the same on both sides.
  const text = typeof raw === "string" ? clipAnswer(raw.replace(/\r\n/g, "\n"), answerClipLimit(field)) : "";
  const inputType = readInputType(field.inputType);
  if (inputType === "phone" && readFieldValidation(field.validation).splitPhoneCountryCode) {
    const code = form.get(name + ":code");
    return joinPhone(typeof code === "string" ? clipAnswer(code, 16) : "", text);
  }
  if (inputType === "time_timezone") {
    const zone = form.get(name + ":zone");
    return joinTimeZone(parseTimeInput(text) ?? text, typeof zone === "string" ? clipAnswer(zone, 64) : "");
  }
  return text;
}
