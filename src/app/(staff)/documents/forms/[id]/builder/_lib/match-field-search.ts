import type { FormFieldType } from "@/generated/prisma/enums";
import { FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";

// Whether a question matches the builder's search: a case-insensitive part of its plain label, its key or its type's name.
// A blank query matches every question. The label is made plain here (not with plainLabel, which is server code).
export function matchFieldSearch(field: { label: string | null; key: string; type: FormFieldType }, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === "") return true;
  const label = (field.label ?? "")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return [label, field.key, FIELD_TYPE_LABEL[field.type]].some((text) => text.toLowerCase().includes(needle));
}
