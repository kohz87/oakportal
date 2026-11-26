"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { revokeAgentTokenAction } from "../actions/revoke-agent-token-action";

export interface RevokeTokenButtonProps {
  tokenId: string;
  name: string;
}

// Revokes an agent token after a confirmation. Its token stops working at once.
export function RevokeTokenButton({ tokenId, name }: RevokeTokenButtonProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const revoke = () => {
    if (!window.confirm("Revoke " + name + "? Its token stops working at once.")) return;
    start(async () => {
      const result = await revokeAgentTokenAction(tokenId);
      setError(result.ok ? null : result.error ?? "The token could not be revoked.");
      router.refresh();
    });
  };
  return (
    <span className="acts">
      <Button size="sm" variant="danger" disabled={pending} onClick={revoke}>
        Revoke
      </Button>
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </span>
  );
}
