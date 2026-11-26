import type { CSSProperties } from "react";

// A signer's colour as the --c custom property that esigning.css reads.
export function colourVar(colour: string): CSSProperties {
  return { "--c": colour } as CSSProperties;
}
