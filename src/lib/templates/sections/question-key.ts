import { fieldKeySchema } from "./oak-node-schemas";

// The key for a question somebody types as words: "Nominee director?" gives "nominee_director". Null when the words leave no usable key.
export function questionKey(words: string): string | null {
  const key = words.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return fieldKeySchema.safeParse(key).success ? key : null;
}
