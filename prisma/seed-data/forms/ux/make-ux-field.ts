// One definition field as a FormField row for createMany: fills the layout width (100), the flags (false) and the key (from
// the label when a definition leaves it out). Stored Json is omitted when absent, never written as null.
import type { Prisma } from "../../../../src/generated/prisma/client";
import { toFieldKey } from "../../../../src/server/forms/to-field-key";
import type { UxFieldInput } from "./ux-form-types";

export type UxFieldRow = Omit<Prisma.FormFieldCreateManyInput, "id" | "workspaceId" | "formId" | "createdAt" | "updatedAt">;

export function makeUxField(def: UxFieldInput, position: number): UxFieldRow {
  const row: UxFieldRow = {
    type: def.type,
    key: def.key ?? toFieldKey(def.label ?? def.type),
    label: def.label ?? null,
    subtext: def.subtext ?? null,
    helpText: def.helpText ?? null,
    placeholder: def.placeholder ?? null,
    inputType: def.inputType ?? null,
    isRequired: def.isRequired ?? false,
    hideLabel: def.hideLabel ?? false,
    isReadOnly: false,
    layoutWidth: def.layoutWidth ?? 100,
    position,
  };
  if (def.options) row.options = def.options as unknown as Prisma.InputJsonValue;
  if (def.validation) row.validation = def.validation as Prisma.InputJsonValue;
  if (def.condition) row.condition = def.condition as Prisma.InputJsonValue;
  return row;
}
