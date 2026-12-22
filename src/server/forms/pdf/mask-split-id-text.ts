import { FILE_NAME_UNSAFE } from "./file-name-unsafe";
import { readsAsIdNumber } from "./reads-as-id-number";
import { idNumberLast4 } from "@/lib/crypto/id-number/id-number-last4";
import { idNumberPrefix } from "@/lib/crypto/id-number/id-number-prefix";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";

// What a file name drops, any space, and the characters nobody sees (soft hyphen, zero-width space and joiners).
const DROPPED = "(?:" + FILE_NAME_UNSAFE.source + "|[\\u00AD\\u200B-\\u200D\\u2060])";
const GAP = "(?:" + DROPPED + "|\\s)*";
// Between a letter and the digits one dash may stand as well, as in ID_NUMBER_SHAPE.
const EDGE = "(" + GAP + "|" + DROPPED + "*-" + DROPPED + "*)";
const SPLIT_ID = new RegExp("[STFGM]" + EDGE + "\\d(?:" + GAP + "\\d){6}" + EDGE + "[A-Z]", "gi");

// Masks the ID numbers in a text that is, or is about to become, a file name. maskIdText knows a number written in one piece; this also
// finds one split by characters the name drops or turns into spaces, and one joined to the text beside it.
export function maskSplitIdText(text: string): string {
  const pattern = new RegExp(SPLIT_ID.source, SPLIT_ID.flags);
  let out = text;
  for (let found = pattern.exec(out); found; found = pattern.exec(out)) {
    const at = found.index;
    const end = at + found[0].length;
    const number = found[0].replace(/[^A-Za-z0-9]/g, "");
    const isId = readsAsIdNumber({
      number,
      before: out.slice(Math.max(0, at - 1), at),
      after: out.slice(end, end + 1),
      spaceAfterFirst: /\s/.test(found[1] ?? ""),
      spaceBeforeLast: /\s/.test(found[2] ?? ""),
    });
    const shown = isId ? (maskIdNumber(idNumberPrefix(number), idNumberLast4(number), true) ?? "") : found[0];
    out = out.slice(0, at) + shown + out.slice(end);
    // Two numbers can share a letter ("S1234567S1234567D"), so the search goes on from the last letter of a masked one.
    pattern.lastIndex = isId ? at + shown.length - 1 : at + 1;
  }
  return maskIdText(out);
}
