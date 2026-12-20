"use client";

import { useEffect, useState } from "react";
import { Button, Dialog, SegmentedControl } from "@/components/ui";
import { DrawPad } from "@/app/(public)/s/[token]/_components/DrawPad";
import { TypePad } from "@/app/(public)/s/[token]/_components/TypePad";
import { UploadPad } from "@/app/(public)/s/[token]/_components/UploadPad";

// The consent line, word for word as Oakcloud shows it.
export const SIGNATURE_CONSENT = 'By selecting "Save signature", I agree that this electronic signature represents my intent for this form.';

export interface PublicSignatureDialogProps {
  open: boolean;
  onClose: () => void;
  onAdopt: (dataUrl: string, applyToAll: boolean) => void;
  showApplyToAll: boolean;
  label: string;
}

// Draw, type or upload a signature in a dialog. Switching the method starts again with a blank picture.
export function PublicSignatureDialog({ open, onClose, onAdopt, showApplyToAll, label }: PublicSignatureDialogProps) {
  const [mode, setMode] = useState<"draw" | "type" | "upload">("draw");
  const [picture, setPicture] = useState<string | null>(null);
  const [applyToAll, setApplyToAll] = useState(false);
  // Each opening starts clean: a cancelled drawing is never saved by the next "Save signature".
  const [session, setSession] = useState(0);
  useEffect(() => {
    if (!open) return;
    setMode("draw");
    setPicture(null);
    setApplyToAll(false);
    setSession((count) => count + 1);
  }, [open]);
  const pad =
    mode === "draw" ? (
      <DrawPad key={"draw" + session} kind="signature" onPicture={setPicture} />
    ) : mode === "type" ? (
      <TypePad key={"type" + session} kind="signature" initial="" onPicture={setPicture} />
    ) : (
      <UploadPad key={"upload" + session} kind="signature" onPicture={setPicture} />
    );
  return (
    <Dialog open={open} onClose={onClose} label={label}>
      <h2>{label}</h2>
      <SegmentedControl
        label="How to add your signature"
        items={[
          { value: "draw", label: "Draw" },
          { value: "type", label: "Type" },
          { value: "upload", label: "Upload" },
        ]}
        value={mode}
        onChange={(value) => {
          setMode(value === "type" ? "type" : value === "upload" ? "upload" : "draw");
          setPicture(null);
        }}
      />
      {pad}
      <p className="mut">{SIGNATURE_CONSENT}</p>
      {showApplyToAll ? (
        <label className="check-row">
          <input type="checkbox" checked={applyToAll} onChange={(event) => setApplyToAll(event.target.checked)} />
          Use this signature for all signature fields in this form
        </label>
      ) : null}
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!picture} onClick={() => picture && onAdopt(picture, applyToAll)}>
          Save signature
        </Button>
      </div>
    </Dialog>
  );
}
