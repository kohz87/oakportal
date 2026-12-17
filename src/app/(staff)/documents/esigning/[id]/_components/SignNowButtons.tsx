"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import { useSignNow } from "./use-sign-now";

// The choices for a signer who is also signed in: sign with the saved signature (when there is one), sign now by hand, or later.
export function SignNowButtons({ envelopeId, selfSign, onLater }: { envelopeId: string; selfSign: SelfSign; onLater?: () => void }) {
  const { opening, error, start } = useSignNow(envelopeId);
  const busy = opening !== null;
  const { canUseSaved, hasSignature, initialsBoxes, hasInitials } = selfSign;
  const handLabel = opening === "hand" ? "Opening…" : "Sign now";
  const autoLabel = opening === "auto" ? "Opening…" : "Sign with my saved signature";
  return (
    <>
      <div className="acts esg-signnow-acts">
        {canUseSaved ? (
          <Button variant="primary" disabled={busy} onClick={() => void start("auto")}>
            {autoLabel}
          </Button>
        ) : null}
        <Button variant={canUseSaved ? "default" : "primary"} disabled={busy} onClick={() => void start("hand")}>
          {handLabel}
        </Button>
        {onLater ? (
          <Button disabled={busy} onClick={onLater}>
            Later
          </Button>
        ) : null}
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {!hasSignature ? (
        <p className="foot-note">
          No saved signature yet. <Link href="/profile/signature">Save a signature</Link> to sign with it next time.
        </p>
      ) : null}
      {initialsBoxes > 0 && canUseSaved ? (
        <p className="foot-note">{hasInitials ? "Your saved initials will be used too." : "You will draw your initials on the page."}</p>
      ) : null}
    </>
  );
}
