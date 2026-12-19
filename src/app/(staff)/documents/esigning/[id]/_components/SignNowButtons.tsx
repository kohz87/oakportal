"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import { useRefreshOnReturn } from "./use-refresh-on-return";
import { useSignNow } from "./use-sign-now";
import { useSignNowOpens } from "./use-sign-now-opens";

// The choices for a signer who is also signed in (the signing page opens in a new tab): sign with the saved signature (when there is one), sign now by hand, or later.
export function SignNowButtons({ envelopeId, selfSign, onLater, onOpened, standing = false }: { envelopeId: string; selfSign: SelfSign; onLater?: () => void; onOpened?: () => void; standing?: boolean }) {
  const router = useRouter();
  const shared = useSignNowOpens(envelopeId);
  const { opening, error, start } = useSignNow(envelopeId, () => {
    shared.record();
    onOpened?.();
  });
  const opened = shared.opens > 0;
  // The standing card is what stays on the page. When it goes (a reload, another page, signing done) the note and the refresh go with it.
  const { clear } = shared;
  useEffect(() => (standing ? clear : undefined), [standing, clear]);
  // The page behind the new tab refreshes each time the sender comes back while a tab was opened, so "It is your turn to sign" goes away after signing.
  useRefreshOnReturn(opened, () => router.refresh());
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
      {opened ? (
        <p className="foot-note" role="status">
          The signing page opened in a new tab. Come back here when you have signed.
        </p>
      ) : null}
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
