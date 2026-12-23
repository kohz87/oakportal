import { isTodayWord } from "./is-today-word";

// True when the box still holds the word "today" (or "t") it was given, and nobody typed it: a stored word, which means a moving day or
// nothing at all. It is posted as it was stored, so saving something else on the same form does not make it a fixed date.
export function isStoredTodayWord(text: string, stored: string | undefined): boolean {
  return stored !== undefined && text === stored && isTodayWord(text);
}
