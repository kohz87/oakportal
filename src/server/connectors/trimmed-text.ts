import { z } from "zod";

// A trimmed string of at most max characters.
export function trimmedText(max: number) {
  return z.string().trim().max(max);
}
