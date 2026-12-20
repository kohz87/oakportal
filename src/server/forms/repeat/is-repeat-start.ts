import { readInputType } from "@/lib/forms/input-type";
import type { SectionField } from "./repeat-types";

export function isRepeatStart(field: SectionField): boolean {
  return field.type === "PAGE_BREAK" && readInputType(field.inputType) === "repeat_start";
}
