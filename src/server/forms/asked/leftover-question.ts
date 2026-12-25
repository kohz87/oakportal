import type { FormField } from "@/generated/prisma/client";
import { isIdNumberKey } from "@/lib/crypto/id-number/is-id-number-key";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { hasChoiceObject } from "@/server/forms/choices/has-choice-object";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { isStoredIdSlot } from "@/server/forms/repeat/is-stored-id-slot";
import { applyAskedQuestion } from "./apply-asked-question";

// A question for an answer that has none left: it is not on the form any more, and the response is from before the wording was kept. Its name
// is the answer key in words, and its type is read from the answer (files are known by the files of the response).
// Plain text under a key that names an ID number (an import may hold one) counts as an ID number, as it did while the question was there.
export function leftoverQuestion(key: string, value: unknown, isFile: boolean): FormField {
  const slots = Array.isArray(value) ? value : [value];
  const namesId = isIdNumberKey(key) || isIdNumberField({ type: "SHORT_TEXT", key, label: null, options: null });
  const isPlain = slots.every((slot) => slot === null || typeof slot === "string" || typeof slot === "number") && !slots.some((slot) => readSignatureImage(slot) !== null);
  const idNumber = !isFile && (slots.some((slot) => isStoredIdSlot(slot)) || (namesId && isPlain));
  const type = isFile
    ? "FILE_UPLOAD"
    : idNumber
      ? "SHORT_TEXT"
      : slots.some((slot) => readSignatureImage(slot) !== null)
        ? "SIGNATURE"
        : hasChoiceObject(value)
          ? Array.isArray(value) ? "MULTIPLE_CHOICE" : "SINGLE_CHOICE"
          : "LONG_TEXT";
  const label = humanizeEnum(key.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/[.\-\s]+/g, "_"));
  return applyAskedQuestion({ key, type, label, ...(idNumber ? { idNumber: true as const } : {}) }, null);
}
