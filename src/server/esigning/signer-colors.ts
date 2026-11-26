const COLORS = ["#4F46E5", "#0E9F6E", "#D9480F", "#BE185D", "#0E7490", "#A16207"];

// Each signer keeps one colour on the placement view, by position in the list.
export function pickSignerColor(index: number): string {
  return COLORS[index % COLORS.length] ?? COLORS[0] ?? "#4F46E5";
}
