// The line a form shows for the whole submit. "N fields need attention" (two or more wrong fields) always shows. The generic
// "Some fields are invalid" is dropped when field messages exist, since each field then speaks for itself, so one wrong
// field shows only its own message. Any other error (not field-related) shows as it is.
export function formSummaryText(state: { ok?: boolean; error?: string; fieldErrors?: Record<string, string[]> } | null | undefined): string {
  if (!state || state.ok || !state.error) return "";
  const hasFieldMessages = Object.values(state.fieldErrors ?? {}).some((messages) => messages.length > 0);
  return hasFieldMessages && /^Some (fields|answers)/.test(state.error) ? "" : state.error;
}
