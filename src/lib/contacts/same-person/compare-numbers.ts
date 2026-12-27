import type { EntryNumber } from "./person-entry";

/** none: one of the two has no ID number. same: they share one. alike: they share none, but one may be a masked or mistyped form of the other. other: they are not the same. */
export type NumbersCompared = "none" | "same" | "alike" | "other";

// What the stored ID numbers of two people of one name say of each other, by hash and last four characters alone. Alike: the last four are the same, or a sign that is no letter or digit stands in one of them ("67D." of "S1234567D.", "**7D")
// and what is left ends the other. Numbers that count (isJudged) decide before those that don't.
export function compareNumbers(one: readonly EntryNumber[], other: readonly EntryNumber[]): NumbersCompared {
  if (one.length === 0 || other.length === 0) return "none";
  const judged = [one, other].map((numbers) => numbers.filter(({ isJudged }) => isJudged));
  const [a, b] = judged.every((numbers) => numbers.length > 0) ? [judged[0]!, judged[1]!] : [one, other];
  if (a.some(({ hash }) => b.some((number) => number.hash === hash))) return "same";
  const plain = (last4: string) => last4.replace(/[^\p{L}\p{N}]/gu, "");
  const mayBe = (x: string, y: string) => x === y || (plain(x) !== x && plain(y).endsWith(plain(x)));
  return a.some(({ last4: x }) => b.some(({ last4: y }) => x !== null && y !== null && (mayBe(x, y) || mayBe(y, x)))) ? "alike" : "other";
}
