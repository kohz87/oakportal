"use client";

import { Card, Icon } from "@/components/ui";
import { FIELD_PRESETS } from "../_lib/field-presets";
import { signerFieldSummary } from "../_lib/signer-field-summary";
import { countNoun } from "@/lib/labels/count-noun";
import { signerColour } from "../_lib/signer-colour";
import type { FieldKind, WizardField, WizardSigner } from "../_lib/wizard-types";
import type { SendProblem } from "../actions/send-problem";
import { colourVar } from "./colour-var";
import { SignatureRuleNote } from "./SignatureRuleNote";
import { SignerChip } from "./SignerChip";

export interface FieldToolsCardProps {
  // Null when nothing is armed; choosing the armed type again disarms it.
  tool: FieldKind | null;
  onTool: (kind: FieldKind | null) => void;
  signers: WizardSigner[];
  activeSignerId: string | null;
  onActive: (signerId: string) => void;
  // Every placed field, for the count beside each signer.
  fields: WizardField[];
  // One line for each page where fields overlap.
  overlaps: { message: string }[];
  gaps: string[];
  problems: SendProblem[];
}

// The sticky field tool: pick a field, pick a signer, then click on the page. Shows the client gaps and the server problems.
export function FieldToolsCard(props: FieldToolsCardProps) {
  const { tool, onTool, signers, activeSignerId, onActive, fields, overlaps, gaps, problems } = props;
  return (
    <Card
      title="Place fields"
      subtitle="Pick a field and who the next one is for, then click on the page or press Enter. Drag a field to move it; drag a corner to resize"
    >
      <div className="ftools">
        {FIELD_PRESETS.map((preset) => (
          <button
            key={preset.kind}
            type="button"
            className={"ftool" + (tool === preset.kind ? " on" : "")}
            aria-pressed={tool === preset.kind}
            onClick={() => onTool(tool === preset.kind ? null : preset.kind)}
          >
            <Icon name={preset.icon} size={16} />
            {preset.label}
          </button>
        ))}
      </div>
      <div className="fs-l">Next field is for</div>
      <div className="chips">
        {signers.map((signer, index) => {
          const on = signer.id === activeSignerId;
          const colour = signerColour(index);
          const own = signerFieldSummary(fields, signer.id);
          return (
            <button
              key={signer.id}
              type="button"
              className={"chip" + (on ? " on esg-signer-on" : "")}
              aria-pressed={on}
              style={on ? colourVar(colour) : undefined}
              onClick={() => onActive(signer.id)}
            >
              <SignerChip name={signer.name} colour={colour} />
              <span className="esg-chip-count">{countNoun(own.count, "field")}</span>
              {own.hasSignature ? null : <span className="esg-chip-count esg-amber">needs a signature</span>}
            </button>
          );
        })}
      </div>
      <SignatureRuleNote />
      {gaps.map((gap, index) => (
        <p key={gap + index} className="foot-note esg-amber">
          {gap}
        </p>
      ))}
      {gaps.length === 0 ? <p className="foot-note esg-green">Every signer and every document has a signature field.</p> : null}
      {overlaps.map((note) => (
        <p key={note.message} className="foot-note esg-amber">
          {note.message}
        </p>
      ))}
      <p className="foot-note">Arrow keys move the selected field (Shift for bigger steps), Delete removes it, Ctrl+D duplicates it.</p>
      {/* The server's signature problems say the same as the lines above, so they are not shown twice. */}
      {problems
        .filter((problem) => problem.code !== "SIGNATURE_MISSING" && problem.code !== "DOCUMENT_WITHOUT_SIGNER")
        .map((problem, index) => (
          <p key={problem.code + index} className="foot-note esg-amber">
            {problem.message}
          </p>
        ))}
    </Card>
  );
}
