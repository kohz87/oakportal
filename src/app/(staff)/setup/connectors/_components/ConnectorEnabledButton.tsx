"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { setConnectorEnabledAction } from "../actions/set-connector-enabled-action";

export interface ConnectorEnabledButtonProps {
  connectorId: string;
  enabled: boolean;
}

// Switches the connector on or off. Switching off also clears its default.
export function ConnectorEnabledButton({ connectorId, enabled }: ConnectorEnabledButtonProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const outcome = await setConnectorEnabledAction(connectorId, !enabled);
            setError(outcome.ok ? null : outcome.error);
          })
        }
      >
        {enabled ? "Switch off" : "Switch on"}
      </Button>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
    </>
  );
}
