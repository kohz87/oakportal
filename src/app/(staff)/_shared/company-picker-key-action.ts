export type CompanyPickerKeyAction = "move" | "choose" | "close" | "pass";

// What the company picker does with a key. Enter only picks while the list is open; closed, it passes through so Enter in a
// dialog submits the form.
export function companyPickerKeyAction(key: string, open: boolean): CompanyPickerKeyAction {
  if (key === "ArrowDown" || key === "ArrowUp") return "move";
  if (key === "Enter" && open) return "choose";
  if (key === "Escape" && open) return "close";
  return "pass";
}
