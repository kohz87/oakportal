const SHOWN = 3;

// The refusal to archive a partial a service variant still uses. Variant names repeat across versions, so each name is shown once:
// up to three, then "and N more".
export function scopeUsersMessage(variantNames: string[]): string {
  const names = [...new Set(variantNames)];
  const shown = names.slice(0, SHOWN).join(", ");
  const more = names.length > SHOWN ? " and " + (names.length - SHOWN) + " more" : "";
  return "This partial is the scope of work of " + shown + more + ". Choose another scope there first.";
}
