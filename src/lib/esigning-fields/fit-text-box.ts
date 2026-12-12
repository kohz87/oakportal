// Pure: no pdf-lib, server or React imports. The caller supplies the measure (the same fonts the PDF uses).
export interface TextBoxLine {
  text: string;
  x: number;
  baseline: number;
}

export interface TextBoxLayout {
  fits: boolean;
  size: number;
  lines: TextBoxLine[];
}

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const MARK = /\p{M}/u;
const PADDING = 4;
const LEFT = 2;
const LEADING = 1.2;

// Lays text out inside a box of width x height points. It tries sizes from the largest down to a floor and takes the first
// size where every line fits and the block fits the height, keeping words whole; then it tries breaking long words at the
// floor. If that does not fit either, it prints every character, smaller than the floor if need be, and reports
// fits: false. Never throws.
export function fitTextBox(input: {
  text: string;
  width: number;
  height: number;
  measure: (text: string, size: number) => number;
}): TextBoxLayout {
  const clean = input.text.replace(/[\s\x00-\x1F\x7F]+/g, " ").trim();
  if (clean === "") return { fits: true, size: 12, lines: [] };
  const { width, height, measure } = input;
  const available = Math.max(1, width - PADDING);
  const start = Math.min(12, height * 0.6);
  const floor = Math.min(6, start);

  interface Token {
    text: string;
    spaceBefore: boolean;
    breakBefore: boolean;
    forced: boolean;
  }

  // Splits one word into pieces: each CJK character is its own piece, a run of other characters is one piece, and a
  // combining mark stays with the character before it.
  const piecesOf = (word: string): string[] => {
    const out: string[] = [];
    for (const ch of word) {
      const startNew = out.length === 0 || (!MARK.test(ch) && (CJK.test(ch) || CJK.test(out[out.length - 1]!)));
      if (startNew) out.push(ch);
      else out[out.length - 1] += ch;
    }
    return out;
  };

  const tokens: Token[] = [];
  clean.split(" ").forEach((word, w) => {
    piecesOf(word).forEach((piece, j) => {
      const first = j === 0;
      tokens.push({
        text: piece,
        spaceBefore: first && w > 0,
        breakBefore: first ? w > 0 : CJK.test(piece) || CJK.test(tokens[tokens.length - 1]!.text),
        forced: false,
      });
    });
  });

  // Breaks a token into single characters (combining marks kept with their base) for the last-resort layout.
  const charsOf = (token: Token, size: number): Token[] => {
    if (measure(token.text, size) <= available) return [token];
    const chars: string[] = [];
    for (const ch of token.text) {
      if (chars.length > 0 && MARK.test(ch)) chars[chars.length - 1] += ch;
      else chars.push(ch);
    }
    return chars.map((text, i) => ({
      text,
      spaceBefore: i === 0 && token.spaceBefore,
      breakBefore: i === 0 && token.breakBefore,
      forced: true,
    }));
  };

  const wrap = (size: number, force: boolean): string[] => {
    const parts = force ? tokens.flatMap((t) => charsOf(t, size)) : tokens;
    const lines: string[] = [];
    let line = parts[0]!.text;
    for (const t of parts.slice(1)) {
      const candidate = line + (t.spaceBefore ? " " : "") + t.text;
      if (measure(candidate, size) <= available) line = candidate;
      else if (t.breakBefore || t.forced) {
        lines.push(line);
        line = t.text;
      } else line = candidate;
    }
    lines.push(line);
    return lines;
  };

  const blockHeight = (count: number, size: number): number => (count - 1) * size * LEADING + size;

  const layout = (fits: boolean, size: number, lines: string[]): TextBoxLayout => {
    const top = (height - blockHeight(lines.length, size)) / 2;
    return {
      fits,
      size,
      lines: lines.map((text, i) => ({ text, x: LEFT, baseline: top + size * 0.8 + i * size * LEADING })),
    };
  };

  const sizes: number[] = [];
  for (let k = 0; ; k++) {
    const s = start - k * 0.5;
    if (s <= floor) break;
    sizes.push(s);
  }
  sizes.push(floor);

  for (const size of sizes) {
    const lines = wrap(size, false);
    const fitsWidth = lines.every((line) => measure(line, size) <= available);
    if (fitsWidth && blockHeight(lines.length, size) <= height) return layout(true, size, lines);
  }

  // Last resort before saying it does not fit: break over-long words at the floor. A signer cannot shorten their own
  // name, so a word wider than a box that has the height for it is accepted.
  let size = floor;
  let lines = wrap(size, true);
  if (blockHeight(lines.length, size) <= height && lines.every((line) => measure(line, size) <= available)) return layout(true, size, lines);
  // A single character wider than the box cannot be split, so the size also comes down for width.
  while ((blockHeight(lines.length, size) > height || lines.some((line) => measure(line, size) > available)) && size > 0.5) {
    size = Math.max(0.5, size * 0.92);
    lines = wrap(size, true);
  }
  return layout(false, size, lines);
}
