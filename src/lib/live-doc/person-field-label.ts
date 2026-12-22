import { fieldLabel } from "@/lib/labels/field-label";
import { REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";

// What one detail of a listed person is called: "ID number" for the officers' idNumber.
export function personFieldLabel(list: string, key: string): string {
  const block = REPEAT_BLOCKS.find((one) => one.list === list);
  return block?.fields.find((field) => field.key === block.alias + "." + key)?.label ?? fieldLabel(key);
}
