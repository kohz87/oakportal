import type { FormField } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { readFieldMapping } from "@/server/forms/read-field-mapping";
import type { AskedQuestion } from "./asked-question";
import { WORDING_RULE_KEYS } from "./wording-rule-keys";

// A question as it was asked, in the shape of a form question, so every reader of a response works on it unchanged. The wording, the type and
// the choices come from the response; the layout, the file-name setting and the record mapping from today's question, when there still is one.
// It has no show or hide rule: what the rules hid was not stored. An ID number question stays one if it was one then or is one now, and an ID
// number written into the wording is masked.
export function applyAskedQuestion(asked: AskedQuestion, today: FormField | null): FormField {
  const wasOrIsId = asked.idNumber === true || (today !== null && isIdNumberField(today));
  const mapTo = wasOrIsId ? "contact.idNumber" : today ? readFieldMapping(today) : null;
  const validation: Record<string, unknown> = { ...asJsonRecord(today?.validation) };
  for (const key of WORDING_RULE_KEYS) delete validation[key];
  return {
    id: today?.id ?? "asked:" + asked.key,
    workspaceId: today?.workspaceId ?? "",
    formId: today?.formId ?? "",
    optionPresetId: null,
    type: asked.type as FormFieldType,
    label: asked.label === null ? null : maskIdText(asked.label),
    key: asked.key,
    placeholder: null,
    subtext: asked.subtext === undefined ? null : maskIdText(asked.subtext),
    helpText: null,
    inputType: asked.inputType ?? null,
    options: { choices: maskIdJson(asked.choices ?? []), mapTo } as FormField["options"],
    validation: { ...validation, ...asked.rules } as FormField["validation"],
    condition: null,
    isRequired: today?.isRequired ?? false,
    hideLabel: false,
    isReadOnly: false,
    layoutWidth: today?.layoutWidth ?? 100,
    position: today?.position ?? 0,
    createdAt: today?.createdAt ?? new Date(0),
    updatedAt: today?.updatedAt ?? new Date(0),
  };
}
