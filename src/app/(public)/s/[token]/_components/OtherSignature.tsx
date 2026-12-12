"use client";

import type { OtherMark } from "../_lib/signing-model";

// Another signer's picture, shown read-only on the document with their name. It is not a button and takes no tab stop.
export function OtherSignature({ mark }: { mark: OtherMark }) {
  const noun = mark.kind === "initials" ? "Initials of " : "Signature of ";
  return (
    <figure
      className="sgn-other"
      style={{ left: mark.x * 100 + "%", top: mark.y * 100 + "%", width: mark.width * 100 + "%", height: mark.height * 100 + "%" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a private picture served through the signing link */}
      <img src={mark.imageUrl} alt={noun + mark.signerName} loading="lazy" />
      <figcaption>{mark.signerName}</figcaption>
    </figure>
  );
}
