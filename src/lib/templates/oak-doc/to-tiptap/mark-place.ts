import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { Converter, WordFormat } from "./convert-types";

// How wide a letter of a number is, at the least and at the most, in times the size of the text.
const NARROW = 0.22;
const WIDE = 0.62;
// Where the bullet or number of a line of a list stands, and its words, in points: hang: how far before its words. first: how far the words of the first line start from those of the others, when they do not start together. The words
// go to the stop after the number: a tab stop of the line, the place its other lines start where the first one stands out, or a usual stop. Null when that stop depends on how wide the number is, or for one that Oakportal cannot place: aligned in another way, or without a tab after it.
export function markPlace(cx: Pick<Converter, "tabStep">, { spacing, listed }: Pick<WordFormat, "spacing" | "listed">, pt: number): { hang: number; first?: number } | null {
  if (!listed || listed.after !== "tab" || listed.align !== "left") return null;
  const from = spacing.left + spacing.first;
  const own = [...spacing.tabs.map(({ at }) => at), ...(spacing.first < 0 ? [spacing.left] : [])].filter((at) => at > from);
  // A number that hangs before its words and has no stop on the way is taken to fit there.
  if (spacing.first < 0 && Math.min(...own) === spacing.left) return { hang: roundPoints(-spacing.first / 20) };
  const last = Math.max(0, ...own);
  const next = (width: number) => {
    const end = from + width * 20;
    return Math.min(...own.filter((at) => at > end), (Math.floor(Math.max(end, last) / cx.tabStep) + 1) * cx.tabStep);
  };
  const [least, most] = [next(NARROW * listed.signs * pt), next(WIDE * listed.signs * pt)];
  if (least !== most || most - from > 6000) return null;
  const first = roundPoints((most - spacing.left) / 20);
  return { hang: roundPoints((most - from) / 20), ...(first === 0 ? {} : { first }) };
}
