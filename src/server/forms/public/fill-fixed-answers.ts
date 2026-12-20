import { isBlankAnswer } from "@/server/forms/is-blank-answer";

// A saved draft's answers with the fixed defaults (read-only and hidden questions) under them: what the draft holds wins, but a blank
// answer, and a blank or missing slot of an entry added after the last save, shows the default (the person can type neither). Returns a copy.
export function fillFixedAnswers(fixed: Readonly<Record<string, unknown>>, draft: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...fixed, ...draft };
  for (const [key, value] of Object.entries(fixed)) {
    const held = draft[key];
    if (Array.isArray(value) && Array.isArray(held)) {
      out[key] = Array.from({ length: Math.max(value.length, held.length) }, (_, entry) => (isBlankAnswer(held[entry]) ? (value[entry] ?? held[entry] ?? "") : held[entry]));
    } else if (key in draft && isBlankAnswer(held) && !Array.isArray(held)) {
      out[key] = value;
    }
  }
  return out;
}
