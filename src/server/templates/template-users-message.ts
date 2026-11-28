const SHOWN = 3;

// The refusal to archive a partial that live templates still use: up to three names, then "and N more".
export function templateUsersMessage(templateNames: string[]): string {
  const names = [...new Set(templateNames)];
  const shown = names.slice(0, SHOWN).join(", ");
  const more = names.length > SHOWN ? " and " + (names.length - SHOWN) + " more" : "";
  return "This partial is used in " + shown + more + ". Remove it from those templates first, or documents made from them would show a missing-partial notice.";
}
