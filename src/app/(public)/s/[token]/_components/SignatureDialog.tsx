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

// The one dialog for a signature or initials: draw it, type it or upload it. The picture becomes the current one of its kind
// and is applied to the box that was opened; boxes already filled show it too.
export function SignatureDialog({
  open,
  kind,
  current,
  count,
  filled,
  others,
  suggestion,
  onUse,
  onClear,
  onRemove,
  onClose,
  problem,
  saved,
}: {
  open: boolean;
  kind: SignatureKind;
  current: string;
  count: number;
  /** Whether the box that was opened already holds the picture. */
  filled: boolean;
  /** How many other boxes of this kind already hold it. */
  others: number;
  suggestion: string;
  onUse(dataUrl: string): void;
  onClear(): void;
  /** Asks to remove the current picture from every box and from saved progress. */
  onRemove(): void;
  onClose(): void;
  /** What the server refused about this picture, if anything. */
  problem?: string;
  /** The signer's saved picture of this kind; only given to a signed-in staff signer. */
  saved?: string;
}) {
  const [mode, setMode] = useState<Mode>("draw");
  const [picture, setPicture] = useState("");
  const initials = kind === "initials";
  const label = initials ? "Your initials" : "Your signature";
  const note =
    others > 0
      ? `The boxes you already ${initials ? "initialled" : "signed"} change to this one.`
      : count > 1
        ? initials
          ? "Each initials box is filled one at a time."
          : "Each signature box is signed one at a time."
        : "";

  return (
    <Dialog open={open} onClose={onClose} label={label}>
      <h2>{label}</h2>
      {problem ? (
        <p className="form-error" role="alert">
          {problem}
        </p>
      ) : null}
      {current ? (
        <div className="sgn-current">
          <span className="foot-note">{initials ? "Current initials" : "Current signature"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser */}
          <img className="sgn-pic" src={current} alt={initials ? "Current initials" : "Current signature"} />
        </div>
      ) : null}
      {saved && saved !== current ? (
        <div className="sgn-current">
          <span className="foot-note">{initials ? "Your saved initials" : "Your saved signature"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from the server */}
          <img className="sgn-pic" src={saved} alt={initials ? "Your saved initials" : "Your saved signature"} />
          <Button onClick={() => onUse(saved)}>{initials ? "Use my saved initials" : "Use my saved signature"}</Button>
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
      {note ? <p className="foot-note">{note}</p> : null}
      {initials ? <p className="foot-note">Initials are kept apart from your signature.</p> : null}
      <div className="acts sgn-acts">
        {current ? (
          <Button variant="ghost" onClick={onRemove}>
            {initials ? "Remove my initials" : "Remove my signature"}
          </Button>
        ) : null}
        <Button onClick={onClose}>Cancel</Button>
        {filled ? (
          <Button variant="danger" onClick={onClear}>
            Clear this box
          </Button>
        ) : null}
        <Button variant="primary" disabled={!picture} onClick={() => onUse(picture)}>
          {initials ? "Use these initials" : "Use this signature"}
        </Button>
      </div>
    </Dialog>
  );
}
