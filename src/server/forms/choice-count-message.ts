import type { FormFieldType } from "@/generated/prisma/enums";

const MIN_CHOICES = 2;

// A question that offers choices needs at least two different ones, or there is nothing to choose between.
// Applies to Single choice and Multiple choice. Choices that differ only by case count once.
export function choiceCountMessage(type: FormFieldType | string, choices: readonly string[]): string | null {
  if (type !== "SINGLE_CHOICE" && type !== "MULTIPLE_CHOICE") return null;
  const distinct = new Set(choices.map((choice) => choice.trim().toLowerCase()).filter((choice) => choice.length > 0));
  return distinct.size >= MIN_CHOICES ? null : "Add at least 2 different choices, one per line.";
}
