import { ENTITY_SUFFIX_EXPRESSIONS, PLURAL_CANONICAL, SIMILARITY_FAMILIES, TERMINAL_ALIASES, TERMINAL_IGNORED_EXPRESSIONS } from "./name-check-rules";

// The word lists the register pattern is built from, all derived from the matching rules so the two cannot drift apart.

const DOMAIN_WORDS = ["COM", "EDU", "GOV", "NET", "ORG", "SG", "CO"];

/** Every word that may stand after the distinctive part of a registered name (ignored endings, short forms, domain endings). Longest first. */
export const REGISTER_ENDING_WORDS: readonly string[] = [
  ...new Set([...ENTITY_SUFFIX_EXPRESSIONS, ...TERMINAL_IGNORED_EXPRESSIONS].flatMap((expression) => expression.split(" ")).concat(Object.keys(TERMINAL_ALIASES), DOMAIN_WORDS)),
].sort((a, b) => b.length - a.length);

const pluralsOf = new Map<string, string[]>();
for (const [plural, singular] of Object.entries(PLURAL_CANONICAL)) pluralsOf.set(singular, [...(pluralsOf.get(singular) ?? []), plural]);

const formsOf = new Map<string, Set<string>>();
for (const word of new Set([...pluralsOf.keys(), ...SIMILARITY_FAMILIES.flatMap((family) => [...family])])) {
  const base = new Set([word]);
  for (const family of SIMILARITY_FAMILIES) if (family.has(word)) for (const member of family) base.add(member);
  for (const member of [...base]) for (const plural of pluralsOf.get(member) ?? []) base.add(plural);
  formsOf.set(word, base);
}

/** Each known word (a word with a plural, or in a similarity family) with every form a registered name may use for it, longest word first. */
export const REGISTER_WORD_FORMS: readonly (readonly [string, readonly string[]])[] = [...formsOf.entries()]
  .map(([word, forms]) => [word, [...forms].sort((a, b) => b.length - a.length)] as const)
  .sort((a, b) => b[0].length - a[0].length);
