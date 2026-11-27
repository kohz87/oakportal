import type { ScopePartial } from "@/server/catalog/list-scope-partials";
import { scopeLabel } from "./scope-label";

export interface ScopeOption {
  value: string;
  label: string;
}

// The choices in a variant's scope select: live partials, plus this variant's own partial when it was archived, so the
// select keeps showing it and a save does not clear it.
export function scopeSelectOptions(partials: readonly ScopePartial[], pinnedId: string | null): ScopeOption[] {
  return partials
    .filter((partial) => !partial.archived || partial.id === pinnedId)
    .map((partial) => ({ value: partial.id, label: scopeLabel(partial) }));
}
