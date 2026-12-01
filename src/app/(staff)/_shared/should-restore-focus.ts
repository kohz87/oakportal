// Focus goes back to the Reveal button when the person chose Hide now or Cancel, or when focus has nowhere else to be (the control that
// had it is gone, so it fell to the page). It is never taken from a field the person is using, for example when the 30 seconds run out.
export function shouldRestoreFocus(chosenByPerson: boolean, focusIsOnPage: boolean): boolean {
  return chosenByPerson || focusIsOnPage;
}
