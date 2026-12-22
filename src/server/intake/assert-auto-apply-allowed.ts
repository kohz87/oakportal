import { PermissionError } from "@/lib/errors";
import { AUTO_APPLY_KEYS, type AutoApplyMode } from "./auto-apply-keys";
import { isKnownBlank } from "./is-known-blank";

export interface AutoApplyCheck {
  fieldKey: string;
  // The value on the record right now, as loadLiveFieldValues reads it. undefined when there is no live reader.
  currentValue: unknown;
  mode: AutoApplyMode;
  // True when this run made or linked the item (DESIGN 3.8). An item a person or the form made is never changed automatically.
  madeOrLinkedByRun: boolean;
}

// The one gate for an automatic write. It returns only when every rule holds: fill-blank mode, an item this run made or linked, a key in
// AUTO_APPLY_KEYS, and a value that is known to be blank now. Otherwise it throws with a plain sentence (the caller skips the field).
export function assertAutoApplyAllowed(check: AutoApplyCheck): void {
  if (check.mode !== "fill_blank") throw new PermissionError("Automatic changes are off for this automation.");
  if (!check.madeOrLinkedByRun) throw new PermissionError("A person made or linked this item, so it is not changed automatically.");
  if (!AUTO_APPLY_KEYS.includes(check.fieldKey)) throw new PermissionError("This field always needs a person to check it.");
  if (!isKnownBlank(check.currentValue)) throw new PermissionError("The field already has a value, so it is left for a person.");
}
