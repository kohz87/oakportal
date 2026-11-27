import type { ScopePartial } from "@/server/catalog/list-scope-partials";

// How a scope-of-work partial is named in the catalog: its display name, marked when it was archived.
export function scopeLabel(partial: ScopePartial): string {
  return (partial.displayName || partial.name) + (partial.archived ? " (archived)" : "");
}
