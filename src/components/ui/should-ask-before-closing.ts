// Whether closing a dialog or panel (Escape, the X, a click outside) must first ask "Discard what you typed?": only when asking is on and something was typed.
export function shouldAskBeforeClosing(enabled: boolean, typed: boolean): boolean {
  return enabled && typed;
}
