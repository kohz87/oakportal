// Whether a button's text is one of the ways out of a dialog (Cancel, Close). Dialog treats these like the X: they ask first when
// something was typed.
export function isLeaveLabel(text: string): boolean {
  const label = text.trim().toLowerCase();
  return label === "cancel" || label === "close";
}
