"use client";

import { useState } from "react";
import { SegmentedControl, UnsavedChangesGuard } from "@/components/ui";
import type { SpecimenKind } from "@/server/profile/schemas";
import { RemoveSpecimenButton } from "./RemoveSpecimenButton";
import { SpecimenEditor } from "./SpecimenEditor";
import { TypedSignatureForm } from "./TypedSignatureForm";

export type SpecimenMode = "type" | "draw" | "upload";

const MODE_LABELS: Record<SpecimenMode, string> = { type: "Type", draw: "Draw", upload: "Upload" };

export interface SpecimenPanelProps {
  kind: SpecimenKind;
  /** Lower-case name used in buttons and messages ("signature", "initials"). */
  label: string;
  /** The ways to make it: Type, Draw and Upload for a signature, Draw and Upload for initials. */
  modes: readonly SpecimenMode[];
  /** The saved image as a PNG data URL, or null when none is saved. */
  image: string | null;
  initialName: string;
  width: number;
  height: number;
}

// One screen for a signature or initials: what is saved now (with Remove), then Type, Draw and Upload as one set of tabs. Every
// way stays on the page while another is shown, so a drawing is not lost by looking at the other tabs; leaving the page with
// something unsaved asks first.
export function SpecimenPanel({ kind, label, modes, image, initialName, width, height }: SpecimenPanelProps) {
  const [mode, setMode] = useState<SpecimenMode>(modes[0] ?? "draw");
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const mark = (key: SpecimenMode) => (value: boolean) => setDirty((current) => (current[key] === value ? current : { ...current, [key]: value }));
  return (
    <div className="spec-panel">
      <UnsavedChangesGuard dirty={Object.values(dirty).some(Boolean)} />
      <div className="spec-current">
        {image ? (
          // A data URL of the person's own PNG; next/image has nothing to optimise here.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="spec-img" src={image} alt={"Your saved " + label} width={width / 2} height={height / 2} />
        ) : (
          <span className="foot-note">{"No " + label + " saved yet."}</span>
        )}
      </div>
      {image ? (
        <div className="acts">
          <RemoveSpecimenButton kind={kind} label={label} />
        </div>
      ) : null}
      <SegmentedControl
        items={modes.map((value) => ({ value, label: MODE_LABELS[value] }))}
        value={mode}
        onChange={(value) => setMode(value as SpecimenMode)}
        label={"How to make your " + label}
        compact
      />
      {modes.includes("type") ? (
        <div hidden={mode !== "type"}>
          <TypedSignatureForm initialName={initialName} onDirtyChange={mark("type")} />
        </div>
      ) : null}
      {modes.includes("draw") ? (
        <div hidden={mode !== "draw"}>
          <SpecimenEditor kind={kind} mode="draw" width={width} height={height} label={label} onDirtyChange={mark("draw")} />
        </div>
      ) : null}
      {modes.includes("upload") ? (
        <div hidden={mode !== "upload"}>
          <SpecimenEditor kind={kind} mode="upload" width={width} height={height} label={label} onDirtyChange={mark("upload")} />
        </div>
      ) : null}
    </div>
  );
}
