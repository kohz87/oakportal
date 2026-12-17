"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export interface SelfSignerButtonProps {
  /** The signed-in person's account name and email; nothing is shown without them. */
  me: { name: string; email: string } | null;
  signers: readonly { email: string }[];
  /** Adds them; returns why not, when they cannot be added. */
  onAdd(me: { name: string; email: string }): string | void;
}

// Step 2's one-press way to add yourself as a signer. It goes once a signer already has your email.
export function SelfSignerButton({ me, signers, onAdd }: SelfSignerButtonProps) {
  const [why, setWhy] = useState<string | null>(null);
  if (!me) return null;
  const mine = me.email.trim().toLowerCase();
  if (signers.some((signer) => signer.email.trim().toLowerCase() === mine)) return null;
  return (
    <div className="acts">
      <Button onClick={() => setWhy(onAdd(me) || null)}>I&apos;m signing this document</Button>
      {why ? (
        <p className="form-error" role="alert">
          {why}
        </p>
      ) : null}
    </div>
  );
}
