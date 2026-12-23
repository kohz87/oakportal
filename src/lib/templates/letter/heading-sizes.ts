import { DEFAULT_LETTER } from "./page-letter";

// The sizes of the three headings, in points, for text of this size: they grow and shrink with it, in halves, which is what Word can store.
export function headingSizes(sizePt: number): [number, number, number] {
  const sized = (pt: number) => Math.round((pt * sizePt * 2) / DEFAULT_LETTER.sizePt) / 2;
  return [sized(16), sized(13), sized(12)];
}
