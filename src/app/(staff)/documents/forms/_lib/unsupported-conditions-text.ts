// The warning shown on a form with conditions Oakportal cannot apply. Null when there are none.
export function unsupportedConditionsText(count: number): string | null {
  if (count <= 0) return null;
  if (count === 1) {
    return "1 question on this form has an imported condition that Oakportal cannot apply, so it shows to everyone. Publishing is blocked while the form has this condition.";
  }
  return `${count} questions on this form have imported conditions that Oakportal cannot apply, so they show to everyone. Publishing is blocked while the form has these conditions.`;
}
