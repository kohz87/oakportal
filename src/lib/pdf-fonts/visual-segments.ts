// A simplified UAX #9 for one line of text: turns logical text into spans in visual (left to right) order, each with its bidi level.
import { bidiClass, type BidiClass } from "./bidi-class";

export interface Segment {
  text: string;
  level: number;
}

interface Item {
  ch: string;
  orig: BidiClass;
  types: BidiClass;
  idx: number;
  keep: boolean;
  level: number;
}

// Returns maximal same-level spans in visual order. Characters inside a span stay in logical order. Controls are removed.
export function visualSegments(text: string, base: "auto" | "ltr" = "auto"): Segment[] {
  const stripped = (cp: number) => (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2067);

  // Resolves one chunk (no isolate markers in it) to its visual spans.
  const resolve = (chars: string[], auto: boolean): Segment[] => {
    const items: Item[] = chars.map((ch, idx) => {
      const cls = bidiClass(ch);
      const cp = ch.codePointAt(0) ?? 0;
      return { ch, orig: cls, types: cls, idx, keep: cp !== 0x200e && cp !== 0x200f, level: 0 };
    });
    const n = items.length;
    if (n === 0) return [];
    const types = items.map((i) => i.types);
    const first = items.find((i) => i.orig === "L" || i.orig === "R" || i.orig === "AL");
    const p = auto && first && first.orig !== "L" ? 1 : 0;
    const sos: BidiClass = p ? "R" : "L";
    const eos = sos;
    const e: BidiClass = p ? "R" : "L";
    const opp: BidiClass = p ? "L" : "R";
    const dirOf = (t: BidiClass): BidiClass | null => (t === "L" ? "L" : t === "R" || t === "EN" || t === "AN" ? "R" : null);

    // W1: a non-spacing mark takes the class before it.
    for (let i = 0; i < n; i++) if (types[i] === "NSM") types[i] = i === 0 ? sos : types[i - 1];
    // W2: a European number after an Arabic letter is an Arabic number.
    let last: BidiClass = sos;
    for (let i = 0; i < n; i++) {
      if (types[i] === "L" || types[i] === "R" || types[i] === "AL") last = types[i];
      else if (types[i] === "EN" && last === "AL") types[i] = "AN";
    }
    // W3: Arabic letters become R.
    for (let i = 0; i < n; i++) if (types[i] === "AL") types[i] = "R";
    // W4: a single separator between two numbers joins them.
    for (let i = 1; i < n - 1; i++) {
      if (types[i] === "ES" && types[i - 1] === "EN" && types[i + 1] === "EN") types[i] = "EN";
      else if (types[i] === "CS" && types[i - 1] === types[i + 1] && (types[i - 1] === "EN" || types[i - 1] === "AN")) {
        types[i] = types[i - 1];
      }
    }
    // W5: a run of terminators next to a European number becomes European.
    for (let s = 0; s < n; ) {
      if (types[s] !== "ET") {
        s++;
        continue;
      }
      let end = s;
      while (end < n && types[end] === "ET") end++;
      if ((s > 0 && types[s - 1] === "EN") || (end < n && types[end] === "EN")) for (let k = s; k < end; k++) types[k] = "EN";
      s = end;
    }
    // W6: leftover separators and terminators become neutral.
    for (let i = 0; i < n; i++) if (types[i] === "ES" || types[i] === "ET" || types[i] === "CS") types[i] = "ON";
    // W7: a European number after a strong L becomes L.
    last = sos;
    for (let i = 0; i < n; i++) {
      if (types[i] === "L" || types[i] === "R") last = types[i];
      else if (types[i] === "EN" && last === "L") types[i] = "L";
    }

    // N0: paired brackets take the direction of their content, or of the text before them.
    const pairs: [number, number][] = [];
    const stack: { at: number; close: string }[] = [];
    const closers: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
    for (let i = 0; i < n; i++) {
      const ch = items[i].ch;
      if (types[i] !== "ON") continue;
      if (closers[ch]) stack.push({ at: i, close: closers[ch] });
      else if (Object.values(closers).includes(ch)) {
        const k = stack.findLastIndex((s) => s.close === ch);
        if (k >= 0) {
          pairs.push([stack[k].at, i]);
          stack.length = k;
        }
      }
    }
    pairs.sort((a, b) => a[0] - b[0]);
    for (const [o, c] of pairs) {
      let inside = false;
      let insideOpp = false;
      for (let k = o + 1; k < c; k++) {
        const d = dirOf(types[k]);
        if (d === e) inside = true;
        else if (d === opp) insideOpp = true;
      }
      let set: BidiClass | null = null;
      if (inside) set = e;
      else if (insideOpp) {
        let ctx: BidiClass = sos;
        for (let k = o - 1; k >= 0; k--) {
          const d = dirOf(types[k]);
          if (d) {
            ctx = d;
            break;
          }
        }
        set = ctx === opp ? opp : e;
      }
      if (set) {
        types[o] = set;
        types[c] = set;
      }
    }

    // N1/N2: neutrals between two runs of the same direction take it; otherwise the paragraph direction.
    const neutral = (t: BidiClass) => t === "WS" || t === "ON";
    for (let i = 0; i < n; ) {
      if (!neutral(types[i])) {
        i++;
        continue;
      }
      let j = i;
      while (j < n && neutral(types[j])) j++;
      const before = i === 0 ? sos : (dirOf(types[i - 1]) ?? e);
      const after = j === n ? eos : (dirOf(types[j]) ?? e);
      const d = before === after ? before : e;
      for (let k = i; k < j; k++) types[k] = d;
      i = j;
    }

    // I1/I2: levels from the resolved classes.
    items.forEach((item, i) => {
      const t = types[i];
      if (!p) item.level = t === "L" ? 0 : t === "R" ? 1 : 2;
      else item.level = t === "R" ? 1 : 2;
      item.types = t;
    });

    // Controls (U+200E/U+200F were strong above) leave the output here; L1 then sets trailing whitespace to the paragraph level.
    const seq = items.filter((i) => i.keep);
    for (let i = seq.length - 1; i >= 0 && seq[i].orig === "WS"; i--) seq[i].level = p;

    // L2: reverse runs from the highest level down to the lowest odd level.
    // Looped, not spread into Math.max: a very long value would overflow the call stack.
    let highest = 0;
    let lowestOdd = Infinity;
    for (const { level } of seq) {
      highest = Math.max(highest, level);
      lowestOdd = Math.min(lowestOdd, level % 2 ? level : level + 1);
    }
    for (let lvl = highest; lvl >= lowestOdd; lvl--) {
      for (let s = 0; s < seq.length; ) {
        if (seq[s].level < lvl) {
          s++;
          continue;
        }
        let end = s;
        while (end < seq.length && seq[end].level >= lvl) end++;
        for (let a = s, b = end - 1; a < b; a++, b--) [seq[a], seq[b]] = [seq[b], seq[a]];
        s = end;
      }
    }

    // Spans of equal level, in visual order; each span's text is its characters in logical order.
    const out: Segment[] = [];
    for (let s = 0; s < seq.length; ) {
      let end = s;
      while (end < seq.length && seq[end].level === seq[s].level) end++;
      const text = seq
        .slice(s, end)
        .sort((a, b) => a.idx - b.idx)
        .map((i) => i.ch)
        .join("");
      out.push({ text, level: seq[s].level });
      s = end;
    }
    return out;
  };

  // Split at isolates (ltr base): each isolate chunk is resolved on its own with auto direction.
  const chunks: { chars: string[]; auto: boolean }[] = [];
  if (base === "auto") {
    const plain = Array.from(text).filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return !stripped(cp) && cp !== 0x2068 && cp !== 0x2069;
    });
    chunks.push({ chars: plain, auto: true });
  } else {
    let buf: string[] = [];
    let inIsolate = false;
    for (const ch of Array.from(text)) {
      const cp = ch.codePointAt(0) ?? 0;
      if (cp === 0x2068) {
        if (!inIsolate) {
          chunks.push({ chars: buf, auto: false });
          buf = [];
          inIsolate = true;
        }
      } else if (cp === 0x2069) {
        if (inIsolate) {
          chunks.push({ chars: buf, auto: true });
          buf = [];
          inIsolate = false;
        }
      } else if (!stripped(cp)) buf.push(ch);
    }
    chunks.push({ chars: buf, auto: inIsolate });
  }

  const result: Segment[] = [];
  for (const chunk of chunks) {
    for (const seg of resolve(chunk.chars, chunk.auto)) {
      const last = result[result.length - 1];
      if (last && last.level === seg.level) last.text += seg.text;
      else result.push({ ...seg });
    }
  }
  return result;
}
