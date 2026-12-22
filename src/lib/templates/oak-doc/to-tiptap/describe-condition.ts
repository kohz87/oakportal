import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { convertedKey } from "./converted-key";

// A Word condition in words: "Directors' fees has a value".
export function describeCondition({ field, operator, value = "" }: OakDocCondition): string {
  const name = ruleFieldLabel(convertedKey(field, null));
  if (operator === "truthy") return name + " has a value";
  if (value === "") return name + (operator === "equals" ? " is blank" : " is not blank");
  return name + (operator === "equals" ? " is " : " is not ") + value;
}
