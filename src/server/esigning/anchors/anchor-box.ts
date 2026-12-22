import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import type { SignatureField } from "@/lib/templates/sections/oak-node-schemas";

const BOX = {
  signature: { type: "SIGNATURE", label: "Signature" },
  name: { type: "NAME", label: "Name" },
  date: { type: "DATE_SIGNED", label: "Date signed" },
} as const satisfies Record<SignatureField, { type: string; label: string }>;

// The signature box a line of a printed signature block gets: on its page, exactly where the line stands.
export function anchorBox(anchor: SignAnchor) {
  return {
    ...BOX[anchor.field],
    pageNumber: anchor.page,
    xPercent: anchor.x,
    yPercent: anchor.y,
    widthPercent: anchor.width,
    heightPercent: anchor.height,
  };
}

export type AnchorBox = ReturnType<typeof anchorBox>;
