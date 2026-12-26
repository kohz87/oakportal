import type { LiveDocument } from "@/lib/live-doc/live-document";
import { formatPersonAnswer } from "@/lib/templates/oak-doc/format-person-answer";

// Wording as it was kept with a batch (wordingOnly leaves out what the answers give), with the answers of the document in its values again as they print: a question that is not asked any more still says what
// somebody answered.
export function withAnswers({ doc, state }: LiveDocument, answers: Readonly<Record<string, string>>): LiveDocument {
  const fields = Object.entries(state.fields).map(([key, field]) => {
    const answer = field.value === "" && Object.hasOwn(answers, key) ? answers[key]! : "";
    const type = field.type === "date" || field.type === "number" || field.type === "currency" ? field.type : "text";
    const option = field.options.find((one) => typeof one !== "string" && one.value === answer);
    const chosen = typeof option === "object" ? option.label : undefined;
    return [key, answer.trim() === "" ? field : { ...field, value: chosen ?? formatPersonAnswer(answer, type).text }];
  });
  return { doc, state: { ...state, fields: Object.fromEntries(fields) } };
}
