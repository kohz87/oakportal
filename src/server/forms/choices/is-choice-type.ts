// The question types whose answer is a choice: one pick, several picks or a dropdown.
export function isChoiceType(type: string | undefined): boolean {
  return type === "SINGLE_CHOICE" || type === "MULTIPLE_CHOICE" || type === "DROPDOWN";
}
