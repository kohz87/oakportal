import type { Prisma } from "@/generated/prisma/client";
import type { FieldOptions } from "./field-options";

// The Json value written to the FormField.options column.
export function toFieldOptionsJson(options: FieldOptions): Prisma.InputJsonObject {
  return { choices: options.choices, mapTo: options.mapTo, presetId: options.presetId };
}
