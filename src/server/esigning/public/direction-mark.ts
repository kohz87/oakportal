import { bidiClass } from "@/lib/pdf-fonts/bidi-class";

// The invisible mark that sets a line's direction: U+200F (right-to-left) when the text's first strong character is
// right-to-left, else U+200E (left-to-right). Text with no strong character gets the left-to-right mark.
export function directionMark(value: string): "\u200F" | "\u200E" {
  for (const ch of value) {
    const cls = bidiClass(ch);
    if (cls === "R" || cls === "AL") return "\u200F";
    if (cls === "L") return "\u200E";
  }
  return "\u200E";
}
