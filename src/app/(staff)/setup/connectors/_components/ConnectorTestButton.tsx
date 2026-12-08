"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { testConnectorAction } from "../actions/test-connector-action";

export interface ConnectorTestButtonProps {
  connectorId: string;
  disabled?: boolean;
  /** Email connectors can also send one test message to the signed-in person. */
  offerSendToMe?: boolean;
  /** The words of the send-to-me box. Default: "Also send a test message to me". */
  sendToMeLabel?: string;
  lastStatus: "PASSED" | "FAILED" | null;
  lastMessage: string | null;
}

// Runs the connection test and shows the result line. Before the first run it shows the last saved result.
export function ConnectorTestButton({ connectorId, disabled, offerSendToMe, sendToMeLabel, lastStatus, lastMessage }: ConnectorTestButtonProps) {
  const [pending, start] = useTransition();
  const [sendToMe, setSendToMe] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const shown = result ?? (lastStatus ? { ok: lastStatus === "PASSED", message: lastMessage ?? "" } : null);

  function run() {
    start(async () => {
      const outcome = await testConnectorAction(connectorId, offerSendToMe === true && sendToMe);
      setResult(outcome.ok ? { ok: outcome.result.ok, message: outcome.result.message } : { ok: false, message: outcome.error });
    });
  }

  return (
    <div className="stack">
      {offerSendToMe ? (
        <label className="field">
          <span>
            <input type="checkbox" checked={sendToMe} onChange={(event) => setSendToMe(event.target.checked)} /> {sendToMeLabel ?? "Also send a test message to me"}
          </span>
        </label>
      ) : null}
      <div>
        <Button size="sm" disabled={disabled || pending} onClick={run}>
          {pending ? "Testing" : "Test"}
        </Button>
      </div>
      {shown ? (
        <p role="status" className={shown.ok ? "foot-note" : "form-error full"}>
          {shown.message}
        </p>
      ) : null}
    </div>
  );
}
