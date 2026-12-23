import type { WordFormat } from "./convert-types";

// What two paragraphs must have in common for Word to draw their lines as one block: the lines and the place.
export function neighbourKey({ spacing }: Pick<WordFormat, "spacing">): string {
  return JSON.stringify([spacing.over, spacing.under, spacing.between, spacing.beside, spacing.left, spacing.right]);
}
