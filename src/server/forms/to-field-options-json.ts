import type { Prisma } from "@/generated/prisma/client";
import type { MappingTarget } from "./mapping-targets";

// The Json value written to the FormField.options column. stored holds the entries as they are to be kept (a text, or an
// imported object with its label and flags), so it is named apart from the read-out values: passing those would drop the labels.
export function toFieldOptionsJson(options: { stored: readonly unknown[]; mapTo: MappingTarget | null; presetId: string | null }): Prisma.InputJsonObject {
  return { choices: options.stored as Prisma.InputJsonArray, mapTo: options.mapTo, presetId: options.presetId };
}
