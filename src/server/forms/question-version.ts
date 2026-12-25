import { createHash } from "node:crypto";
import type { FormField } from "@/generated/prisma/client";

// A fingerprint of everything the question panel can change. The panel sends back the one it opened with, so a save made on top of somebody
// else's change is refused. Not updatedAt: that also moves when any question is reordered, which is no reason to refuse a save.
export function questionVersion(field: FormField): string {
  const { key, type, label, placeholder, subtext, helpText, inputType, options, optionPresetId, validation, condition, isRequired, hideLabel, isReadOnly, layoutWidth } = field;
  return createHash("sha256")
    .update(JSON.stringify([key, type, label, placeholder, subtext, helpText, inputType, options, optionPresetId, validation, condition, isRequired, hideLabel, isReadOnly, layoutWidth]))
    .digest("hex")
    .slice(0, 32);
}
