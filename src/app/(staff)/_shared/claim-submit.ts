// Takes the one place for a save that is about to start. False when a save is already on its way, so a double click or a
// second Enter does not send the form twice.
export function claimSubmit(saving: { current: boolean }): boolean {
  if (saving.current) return false;
  saving.current = true;
  return true;
}
