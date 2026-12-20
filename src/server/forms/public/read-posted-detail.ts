import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { DETAIL_CLIP_LIMIT } from "./answer-clip-limit";
import { clipAnswer } from "./clip-answer";
import { detailInputName } from "./detail-input-name";

// The Other text posted for one option (top level, or a child when child is given). Read only when the option has an Other box.
export function readPostedDetail(form: FormData, key: string, option: FieldChoice, index: number, child?: number): string {
  if (!option.allowTextInput) return "";
  const raw = form.get(detailInputName(key, index, child));
  return typeof raw === "string" ? clipAnswer(raw, DETAIL_CLIP_LIMIT) : "";
}
