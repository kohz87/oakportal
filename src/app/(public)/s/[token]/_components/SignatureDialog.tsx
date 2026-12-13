"use client";

import { useState } from "react";
import { Button, Dialog, SegmentedControl } from "@/components/ui";
import type { SignatureKind } from "../_lib/signing-model";
import { DrawPad } from "./DrawPad";
import { TypePad } from "./TypePad";
import { UploadPad } from "./UploadPad";

type Mode = "draw" | "type" | "upload";

const MODES = [
  { value: "draw", label: "Draw" },
  { value: "type", label: "Type" },
  { value: "upload", label: "Upload" },
];

// The one dialog for a signature or initials: draw it, type it or upload it. The picture goes to every box of its kind.
export function SignatureDialog({
  open,
  kind,
  current,
  count,
  suggestion,
  onUse,
  onRemove,
  onClose,
  problem,
}: {
  open: boolean;
  kind: SignatureKind;
  current: string;
  count: number;
  suggestion: string;
  onUse(dataUrl: string): void;
  onRemove(): void;
  onClose(): void;
  /** What the server refused about this picture, if anything. */
  problem?: string;
}) {
  const [mode, setMode] = useState<Mode>("draw");
  const [picture, setPicture] = useState("");
  const initials = kind === "initials";
  const noun = initials ? "initials" : "signature";
  const label = initials ? "Your initials" : "Your signature";

  return (
    <Dialog open={open} onClose={onClose} label={label}>
      <h2>{label}</h2>
      {problem ? (
        <p className="form-error" role="alert">
          {problem}
        </p>
      ) : null}
      {current ? (
        <div>
          <span className="foot-note">{initials ? "Current initials" : "Current signature"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser */}
          <img className="sgn-pic" src={current} alt={initials ? "Current initials" : "Current signature"} />
        </div>
      ) : null}
      <SegmentedControl
        label="How to make it"
        items={MODES}
        value={mode}
        onChange={(next) => {
          setMode(next as Mode);
          setPicture("");
        }}
      />
      {mode === "draw" ? <DrawPad kind={kind} onPicture={setPicture} /> : null}
      {mode === "type" ? <TypePad kind={kind} initial={initials ? suggestion : ""} onPicture={setPicture} /> : null}
      {mode === "upload" ? <UploadPad kind={kind} onPicture={setPicture} /> : null}
      {count > 1 ? <p className="foot-note">{`This goes in ${count === 2 ? "both" : "all " + count} ${noun} boxes.`}</p> : null}
      {initials ? <p className="foot-note">Initials are kept apart from your signature.</p> : null}
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        {current ? (
          <Button variant="danger" onClick={onRemove}>
            {"Remove " + noun}
          </Button>
        ) : null}
        <Button variant="primary" disabled={!picture} onClick={() => onUse(picture)}>
          {initials ? "Use these initials" : "Use this signature"}
        </Button>
      </div>
    </Dialog>
  );
}
