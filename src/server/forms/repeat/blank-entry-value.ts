// The empty value stored for one slot of a repeating question.
export function blankEntryValue(type: string): "" | string[] {
  return type === "MULTIPLE_CHOICE" ? [] : "";
}
