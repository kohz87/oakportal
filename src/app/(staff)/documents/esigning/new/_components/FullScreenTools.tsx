"use client";

import { SelectInput } from "@/components/ui";
import { FIELD_PRESETS } from "../_lib/field-presets";
import type { FieldKind, WizardSigner } from "../_lib/wizard-types";

export interface FullScreenToolsProps {
  tool: FieldKind;
  onTool: (kind: FieldKind) => void;
  signers: WizardSigner[];
  activeSignerId: string | null;
  onActive: (signerId: string) => void;
  /** Signers and documents still missing a signature, as on the Place fields card. */
  gaps: string[];
}

// The field type and signer choices of the Place fields card, as two compact lists for the full screen page.
export function FullScreenTools({ tool, onTool, signers, activeSignerId, onActive, gaps }: FullScreenToolsProps) {
  return (
    <div className="fs-tools">
      <SelectInput
        aria-label="Field to place"
        value={tool}
        onChange={(event) => onTool(event.currentTarget.value as FieldKind)}
        options={FIELD_PRESETS.map((preset) => ({ value: preset.kind, label: preset.label }))}
      />
      <SelectInput
        aria-label="Signer for new fields"
        value={activeSignerId ?? ""}
        onChange={(event) => onActive(event.currentTarget.value)}
        options={signers.map((signer) => ({ value: signer.id, label: signer.name }))}
      />
      {gaps.length > 0 ? <p className="foot-note esg-amber fs-gaps">{"Still needs a signature: " + gaps.join("; ")}</p> : null}
    </div>
  );
}
