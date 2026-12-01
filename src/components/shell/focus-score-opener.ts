// Hands focus to the button that opens Ask Score: the round one beside the page, or the one in the top bar where the round one is not drawn (narrow windows).
export function focusScoreOpener(): void {
  const openers = document.querySelectorAll<HTMLElement>(".sfab, .top-score");
  for (const opener of openers) {
    if (opener.getClientRects().length > 0) {
      opener.focus();
      return;
    }
  }
}
