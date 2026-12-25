import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";

// keys: what a template asks. withText: what it asks once the text of its resolutions is given in place of those it starts with, that text among them; null when there is no
// such choice.
export type TemplateKeys = { keys: string[]; withText: string[] | null };

// The keys to give for a template, by those that have a value already. Pure: the step editor uses it too.
export function keysToGive({ keys, withText }: TemplateKeys, given: readonly string[]): string[] {
  return withText && given.includes(RESOLUTIONS_TEXT_KEY) ? withText : keys;
}
