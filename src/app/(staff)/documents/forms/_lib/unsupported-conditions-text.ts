// The warning shown on a form with show or hide rules Oakportal cannot check. Null when there are none.
export function unsupportedConditionsText(count: number): string | null {
  if (count <= 0) return null;
  if (count === 1) {
    return "1 question on this form has a show or hide rule that Oakportal cannot check, so it may show or hide at the wrong time. Publishing is blocked while the form has this rule.";
  }
  return `${count} questions on this form have show or hide rules that Oakportal cannot check, so they may show or hide at the wrong time. Publishing is blocked while the form has these rules.`;
}
