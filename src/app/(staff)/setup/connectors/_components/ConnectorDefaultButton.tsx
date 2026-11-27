"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { setConnectorDefaultAction } from "../actions/set-connector-default-action";

export interface ConnectorDefaultButtonProps {
  connectorId: string;
  isDefault: boolean;
  enabled: boolean;
}

// Makes this connector the default of its type. Needs the connector to be switched on.
export function ConnectorDefaultButton({ connectorId, isDefault, enabled }: ConnectorDefaultButtonProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (isDefault) return <Button size="sm" disabled>Default</Button>;
  return (
    <>
      <Button
        size="sm"
        disabled={!enabled || pending}
        onClick={() =>
          start(async () => {
            const outcome = await setConnectorDefaultAction(connectorId);
            setError(outcome.ok ? null : outcome.error);
          })
        }
      >
        Make default
      </Button>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
    </>
  );
}
