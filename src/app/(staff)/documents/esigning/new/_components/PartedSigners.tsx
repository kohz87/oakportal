"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { confirmSignersAction } from "../actions/confirm-signers-action";
import type { WizardControls } from "./wizard-controls";

// "X was one person when this envelope was made and is two now. Look who signs." over the signers, until they are changed or somebody says that they are right. Nothing waits for it.
export function PartedSigners({ ctl }: { ctl: WizardControls }) {
  const { envelopeId, partedSigners, signers } = ctl.state;
  const [busy, setBusy] = useState(false);
  if (!envelopeId || !partedSigners || partedSigners.before !== JSON.stringify(signers)) return null;
  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    const result = await confirmSignersAction({ envelopeId }).catch(() => null);
    setBusy(false);
    if (result?.ok) ctl.update({ partedSigners: undefined });
    else ctl.setError(result?.error ?? "Oakportal could not be reached. Check your connection and try again.");
  };
  return (
    <div className="li boxed billing-banner same-person" role="status">
      <span className="a">
        <span>{partedSigners.names.map((name) => name + " was one person when this envelope was made and is two now.").join(" ") + " Look who signs."}</span>
      </span>
      <Button size="sm" aria-disabled={busy || undefined} onClick={() => void confirm()}>
        The signers are right
      </Button>
    </div>
  );
}
