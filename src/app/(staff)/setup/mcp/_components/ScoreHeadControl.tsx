"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { DisconnectScoreButton } from "./DisconnectScoreButton";
import { ScoreConnectionPanel, type ScoreConnectionPanelProps } from "./ScoreConnectionPanel";

// The head button for Score: "Disconnect Score" while connected, otherwise "Connect Score", which opens a dialog with
// the address form. The dialog stays mounted after connecting so the new token can be copied once.
export function ScoreHeadControl(props: ScoreConnectionPanelProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {props.connected ? <DisconnectScoreButton /> : <Button onClick={() => setOpen(true)}>Connect Score</Button>}
      <Dialog open={open} onClose={() => setOpen(false)} label="Score connection">
        <h2>Score connection</h2>
        <ScoreConnectionPanel {...props} />
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
