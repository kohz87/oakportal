"use client";

import type { OtherMark, PageSize } from "../_lib/signing-model";
import { FieldPreviewText } from "./FieldPreviewText";

// What another signer has put in one box, shown read-only on the document: their picture with their name, or their words as they print. It is not a button
// and takes no tab stop.
export function OtherSignature({ mark, size }: { mark: OtherMark; size: PageSize | null }) {
  const place = { left: mark.x * 100 + "%", top: mark.y * 100 + "%", width: mark.width * 100 + "%", height: mark.height * 100 + "%" };
  if (mark.kind === "text") {
    return (
      <div className="sgn-other sgn-other-text" style={place}>
        <span className="sr-only">{"Filled in by " + mark.signerName + ": " + mark.text}</span>
        {size ? <FieldPreviewText value={mark.text} width={mark.width * size.width} height={mark.height * size.height} /> : null}
      </div>
    );
  }
  const noun = mark.kind === "initials" ? "Initials of " : "Signature of ";
  return (
    <figure className="sgn-other" style={place}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a private picture served through the signing link */}
      <img src={mark.imageUrl} alt={noun + mark.signerName} loading="lazy" />
      <figcaption>{mark.signerName}</figcaption>
    </figure>
  );
}
