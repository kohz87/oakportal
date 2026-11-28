export type CompanyPickerKeyAction = "move" | "choose" | "dismiss" | "close" | "pass";

// What the company picker does with a key. Enter picks while the list is open and a row is highlighted; open with no row
// highlighted it only closes the list (so the person is never stuck in it, and a second Enter submits the form); closed, it
// passes through so Enter in a dialog submits the form.
export function companyPickerKeyAction(key: string, open: boolean, highlighted = true): CompanyPickerKeyAction {
  if (key === "ArrowDown" || key === "ArrowUp") return "move";
  if (key === "Enter" && open) return highlighted ? "choose" : "dismiss";
  if (key === "Escape" && open) return "close";
  return "pass";
}
