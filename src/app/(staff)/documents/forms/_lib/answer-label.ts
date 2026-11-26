import type { FormField } from "@/generated/prisma/client";

// The question label for a stored answer key, falling back to the key itself.
export function answerLabel(fields: readonly FormField[], key: string): string {
  return fields.find((field) => field.key === key)?.label ?? key;
}
