"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Dialog } from "@/components/ui";
import { revokeAgentTokenAction } from "../actions/revoke-agent-token-action";

export interface RevokeTokenButtonProps {
  tokenId: string;
  name: string;
}

// The red Revoke button; it opens a confirm dialog. The token stops working at once; calls already logged stay in the audit log.
export function RevokeTokenButton({ tokenId, name }: RevokeTokenButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const revoke = () => {
    start(async () => {
      const result = await revokeAgentTokenAction(tokenId);
      if (result.ok) {
        setError(null);
        setOpen(false);
      } else {
        setError(result.error ?? "The token could not be revoked.");
      }
      router.refresh();
    });
  };
  return (
    <>
      <Button size="sm" variant="danger" onClick={() => setOpen(true)}>
        Revoke
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label={"Revoke " + name}>
        <h2>Revoke {name}?</h2>
        <p className="mut">Its token stops working at once. Calls already logged stay in the audit log.</p>
        {error ? <p role="alert" className="form-error">{error}</p> : null}
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Keep</Button>
          <Button variant="danger" disabled={pending} onClick={revoke}>Revoke access</Button>
        </div>
      </Dialog>
    </>
  );
}
