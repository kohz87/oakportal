"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import { SignNowButtons } from "./SignNowButtons";

// Shown once, after the envelope is sent, to a signer who is also signed in and whose turn it is. Closing it in any way keeps
// the envelope as it is and drops the "sent" marker from the address, so a reload does not show it again.
export function SignNowPrompt({ envelopeId, selfSign, closeHref }: { envelopeId: string; selfSign: SelfSign; closeHref: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const close = () => {
    setOpen(false);
    router.replace(closeHref, { scroll: false });
  };
  return (
    <Dialog open={open} onClose={close} label="You are a signer. Sign now?">
      <h2>You are a signer. Sign now?</h2>
      <p className="foot-note">You can also sign later from this page.</p>
      <SignNowButtons envelopeId={envelopeId} selfSign={selfSign} onLater={close} onOpened={close} />
    </Dialog>
  );
}
