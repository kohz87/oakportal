"use client";

import { SelectInput } from "@/components/ui";
import { FIELD_PRESETS } from "../_lib/field-presets";
import { signerFieldSummary } from "../_lib/signer-field-summary";
import type { FieldKind, WizardField, WizardSigner } from "../_lib/wizard-types";

export interface FullScreenToolsProps {
  tool: FieldKind | null;
  onTool: (kind: FieldKind | null) => void;
  signers: WizardSigner[];
  activeSignerId: string | null;
  onActive: (signerId: string) => void;
  fields: WizardField[];
  /** Signers and documents still missing a signature, as on the Place fields card. */
  gaps: string[];
}

// The field type and signer choices of the Place fields card, as two compact lists for the full screen page.
export function FullScreenTools({ tool, onTool, signers, activeSignerId, onActive, fields, gaps }: FullScreenToolsProps) {
  return (
    <div className="fs-tools">
      <SelectInput
        aria-label="Field to place"
        value={tool ?? ""}
        onChange={(event) => onTool((event.currentTarget.value || null) as FieldKind | null)}
        options={[{ value: "", label: "No field" }, ...FIELD_PRESETS.map((preset) => ({ value: preset.kind, label: preset.label }))]}
      />
      <SelectInput
        aria-label="Signer for new fields"
        value={activeSignerId ?? ""}
        onChange={(event) => onActive(event.currentTarget.value)}
        options={signers.map((signer) => {
          const own = signerFieldSummary(fields, signer.id);
          return { value: signer.id, label: signer.name + " (" + (own.hasSignature ? own.count : own.count + ", needs a signature") + ")" };
        })}
      />
      {gaps.length > 0 ? <p className="foot-note esg-amber fs-gaps">{gaps.join(" ")}</p> : null}
    </div>
  );
}
