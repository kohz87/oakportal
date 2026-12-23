import { lastLook } from "./last-look";
import { FONT_LOOK, INK_LOOK, SIZE_LOOK } from "./letter-look";

// The marks of both, where the font, size and colour of the second win over those of the first.
export function joinLooks(under: ReadonlySet<string>, over: ReadonlySet<string>): Set<string> {
  const kinds = [FONT_LOOK, SIZE_LOOK, INK_LOOK] as const;
  const joined = new Set([...under, ...over].filter((mark) => !kinds.some((kind) => mark.startsWith(kind))));
  for (const kind of kinds) {
    const look = lastLook(over, kind) ?? lastLook(under, kind);
    if (look !== null) joined.add(kind + look);
  }
  return joined;
}
