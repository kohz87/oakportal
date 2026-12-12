"use client";

import { AnchoredLayer } from "./AnchoredLayer";
import { SigningList } from "./SigningList";
import type { SigningSummary } from "../_lib/signing-summary";

// The signatures of an envelope as a bar and "1/2 signed". Hover, keyboard focus or a tap shows who is still to sign.
export function SignatureProgress({
  signing,
  title,
}: {
  signing: SigningSummary;
  title: string;
}) {
  if (signing.total === 0) return <span>No signers yet</span>;
  const count = `${signing.signed}/${signing.total} signed`;
  return (
    <AnchoredLayer
      hover
      label="Signatures"
      buttonLabel={`${signing.signed} of ${signing.total} signed, ${title}. Show who is still to sign`}
      buttonClassName="esg-sig"
      button={
        <>
          <span className="bar" aria-hidden="true">
            <span
              style={{ width: `${(signing.signed / signing.total) * 100}%` }}
            />
          </span>
          <span>{count}</span>
        </>
      }
    >
      <SigningList signing={signing} />
    </AnchoredLayer>
  );
}
