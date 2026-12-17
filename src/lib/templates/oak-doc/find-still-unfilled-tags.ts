import { readFieldTexts } from "./read-field-texts";

const PROMPT = /^(?:Click here to enter text\.?\s*)+$/i;

// Which of the fields that were unfilled in a Word file are still unfilled after it was edited. A field is judged by its text, not by Word's
// "showing placeholder" mark, which an editor may leave on a filled control: it is still unfilled when it is empty, holds Word's prompt, or
// reads as its placeholder. A control the edit removed counts as filled unless its placeholder is left behind as ordinary text. The
// placeholders of the fields still unfilled are returned, to be passed back as `recorded` next time: by then the earlier file may no longer
// have the control to read them from. A tag with neither cannot be judged and stays listed.
export async function findStillUnfilledTags(
  before: Uint8Array,
  after: Uint8Array,
  tags: readonly string[],
  recorded: Readonly<Record<string, readonly string[]>> = {},
): Promise<{ missing: string[]; placeholderText: Record<string, string[]> }> {
  const [old, edited] = await Promise.all([readFieldTexts(before), readFieldTexts(after)]);
  const placeholderText: Record<string, string[]> = {};
  const missing = tags.filter((tag) => {
    const placeholders = recorded[tag] ?? old.fields.get(tag);
    if (!placeholders) return true;
    const now = edited.fields.get(tag);
    const unfilled = now
      ? now.some((text) => text === "" || PROMPT.test(text) || placeholders.includes(text))
      : placeholders.some((text) => {
          const left = text === "" ? 0 : edited.text.split(text).length - 1;
          return left > 0 && left >= old.text.split(text).length - 1;
        });
    if (unfilled) placeholderText[tag] = [...placeholders];
    return unfilled;
  });
  return { missing, placeholderText };
}
