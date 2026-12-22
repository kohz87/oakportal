import type { FormField } from "@/generated/prisma/client";
import { buildIdNumberValue } from "./build-id-number-value";
import type { ValidatedAnswers } from "./answer-types";
import { readOptionsColumn } from "@/server/forms/read-options-column";
import { mappingTargetLabel } from "./mapping-target-label";
import { toTargetValue } from "./to-target-value";
import type { MappingTarget } from "./mapping-targets";
import type { MappedAnswer } from "./to-proposal-field-rows";

export interface CollectedAnswers {
  mapped: MappedAnswer[];
  // Clear text of the mapped answers that are not ID numbers, used to name the respondent. ID numbers are never here.
  clearByTarget: Map<MappingTarget, string>;
}

// The answers that map onto a record field, with the value each would propose. ID numbers become { masked, encrypted }.
export function collectMappedAnswers(fields: readonly FormField[], values: ValidatedAnswers): CollectedAnswers {
  const mapped: MappedAnswer[] = [];
  const clearByTarget = new Map<MappingTarget, string>();
  for (const field of fields) {
    const target = readOptionsColumn(field.options).mapTo;
    const value = values[field.key];
    if (!target || typeof value !== "string") continue;
    const label = field.label ?? mappingTargetLabel(target);
    if (target === "contact.idNumber") {
      mapped.push({ target, label, incoming: buildIdNumberValue(value) });
    } else {
      mapped.push({ target, label, incoming: toTargetValue(target, value) });
      clearByTarget.set(target, value);
    }
  }
  return { mapped, clearByTarget };
}
