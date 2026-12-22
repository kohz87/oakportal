import { ANSWER_SOURCE_PREFIX, CONST_SOURCE_PREFIX, MAX_CONST_SOURCE_LENGTH, TODAY_SOURCE, type PlaceholderSource } from "./placeholder-source";

// Reads the stored text of a placeholder source. Null when the text is not one of the three forms, so a bad setting is refused, not guessed.
export function parsePlaceholderSource(text: string): PlaceholderSource | null {
  if (text === TODAY_SOURCE) return { kind: "today" };
  if (text.startsWith(ANSWER_SOURCE_PREFIX)) {
    const key = text.slice(ANSWER_SOURCE_PREFIX.length);
    return /^[A-Za-z0-9_.-]{1,100}$/.test(key) ? { kind: "answer", key } : null;
  }
  if (text.startsWith(CONST_SOURCE_PREFIX)) {
    const value = text.slice(CONST_SOURCE_PREFIX.length).trim();
    return value !== "" && value.length <= MAX_CONST_SOURCE_LENGTH ? { kind: "const", text: value } : null;
  }
  return null;
}
