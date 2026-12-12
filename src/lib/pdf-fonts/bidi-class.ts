// Bidirectional class of one character, for the simplified UAX #9 in visual-segments.ts.

export type BidiClass = "L" | "R" | "AL" | "AN" | "EN" | "ES" | "ET" | "CS" | "NSM" | "WS" | "ON";

// Returns the bidi class of a single code point. Checked in the order the table in the plan gives: the first match wins.
export function bidiClass(ch: string): BidiClass {
  const cp = ch.codePointAt(0) ?? 0;
  const between = (lo: number, hi: number) => cp >= lo && cp <= hi;
  if (cp === 0x200f) return "R";
  if (cp === 0x061c) return "AL";
  if (cp === 0x200e) return "L";
  if (between(0x600, 0x605) || between(0x660, 0x669) || cp === 0x66b || cp === 0x66c || cp === 0x6dd) return "AN";
  if (between(0x30, 0x39) || between(0x6f0, 0x6f9)) return "EN";
  if (/[\p{Mn}\p{Me}]/u.test(ch) || cp === 0x200c || cp === 0x200d) return "NSM";
  if (
    cp !== 0x60c &&
    (between(0x600, 0x6ff) || between(0x750, 0x77f) || between(0x8a0, 0x8ff) || between(0xfb50, 0xfdff) || between(0xfe70, 0xfefe))
  ) {
    return "AL";
  }
  if (between(0x590, 0x5ff) || between(0xfb1d, 0xfb4f)) return "R";
  if (cp === 0x2b || cp === 0x2d || cp === 0x2212) return "ES";
  if (cp === 0x23 || cp === 0x24 || cp === 0x25 || cp === 0xb0 || /\p{Sc}/u.test(ch)) return "ET";
  if ([0x2c, 0x2e, 0x2f, 0x3a, 0xa0, 0x60c].includes(cp)) return "CS";
  if (/\s/u.test(ch)) return "WS";
  if (/[\p{L}\p{N}\p{Mc}]/u.test(ch)) return "L";
  return "ON";
}
