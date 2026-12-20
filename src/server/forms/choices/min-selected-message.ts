// The minimum-ticks line for a question. "Choose at least 2 for "Label"." (singular for 1).
export function minSelectedMessage(label: string | null, minimum: number): string {
  const count = minimum === 1 ? "1" : String(minimum);
  const subject = label && label.trim() !== "" ? ' for "' + label.trim() + '"' : " for this question";
  return "Choose at least " + count + subject + ".";
}
