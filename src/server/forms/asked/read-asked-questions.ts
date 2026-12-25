import { FormFieldType } from "@/generated/prisma/enums";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import type { AskedQuestion } from "./asked-question";

// The stored wording of a response, or null when it has none (it was sent before the wording was kept, or the value cannot be read). Never
// throws: an entry that cannot be read is dropped, and its answer then shows like any answer with no stored wording.
export function readAskedQuestions(raw: unknown): AskedQuestion[] | null {
  const { questions } = asJsonRecord(raw);
  if (!Array.isArray(questions)) return null;
  const seen = new Set<string>();
  const out: AskedQuestion[] = [];
  for (const entry of questions) {
    const item = asJsonRecord(entry);
    const { key, type } = item;
    if (typeof key !== "string" || key === "" || seen.has(key) || typeof type !== "string" || !Object.hasOwn(FormFieldType, type)) continue;
    seen.add(key);
    out.push({
      key,
      type,
      label: typeof item.label === "string" ? item.label : null,
      ...(typeof item.inputType === "string" ? { inputType: item.inputType } : {}),
      ...(typeof item.subtext === "string" ? { subtext: item.subtext } : {}),
      ...(Array.isArray(item.choices) ? { choices: item.choices } : {}),
      ...(typeof item.choicesLeftOut === "number" ? { choicesLeftOut: item.choicesLeftOut } : {}),
      rules: asJsonRecord(item.rules),
      ...(item.idNumber === true ? { idNumber: true as const } : {}),
    });
  }
  return out;
}
