"use client";

import { colourVar } from "./colour-var";

export interface SignerChipProps {
  name: string;
  colour: string;
}

// A signer's name with a dot in their colour, as in the mockup.
export function SignerChip({ name, colour }: SignerChipProps) {
  return (
    <span className="sgn">
      <i style={colourVar(colour)} />
      {name}
    </span>
  );
}
