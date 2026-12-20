import type { CSSProperties } from "react";
import type { InfoBlock } from "@/server/forms/public/public-form-view";

// The padding a block stores, side by side. A side that is not stored keeps the box's own padding (as Oakcloud did), so
// only the stored sides become inline pixel values (numbers 0 to 80, already checked by the reader).
export function infoBlockPadding(info: InfoBlock): CSSProperties | undefined {
  const p = info.padding;
  if (!p) return undefined;
  const style: CSSProperties = {
    ...(p.top !== null ? { paddingTop: p.top } : {}),
    ...(p.right !== null ? { paddingRight: p.right } : {}),
    ...(p.bottom !== null ? { paddingBottom: p.bottom } : {}),
    ...(p.left !== null ? { paddingLeft: p.left } : {}),
  };
  return Object.keys(style).length > 0 ? style : undefined;
}
