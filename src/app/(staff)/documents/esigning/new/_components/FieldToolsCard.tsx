"use client";

import { Card, Icon } from "@/components/ui";
import { FIELD_PRESETS } from "../_lib/field-presets";
import { signerColour } from "../_lib/signer-colour";
import type { FieldKind, WizardSigner } from "../_lib/wizard-types";
import type { SendProblem } from "../actions/send-problem";
import { colourVar } from "./colour-var";
import { SignatureRuleNote } from "./SignatureRuleNote";
import { SignerChip } from "./SignerChip";

export interface FieldToolsCardProps {
  tool: FieldKind;
  onTool: (kind: FieldKind) => void;
  signers: WizardSigner[];
  allSigners: WizardSigner[];
  activeSignerId: string | null;
  onActive: (signerId: string) => void;
  gaps: string[];
  problems: SendProblem[];
}

// The sticky field tool: pick a field, pick a signer, then click on the page. Shows the client gaps and the server problems.
export function FieldToolsCard(props: FieldToolsCardProps) {
  const { tool, onTool, signers, allSigners, activeSignerId, onActive, gaps, problems } = props;
  return (
    <Card
      title="Place fields"
      subtitle="Pick a field and a signer, then click on the page. Drag a field to move it; drag its corner to resize"
    >
      <div className="ftools">
        {FIELD_PRESETS.map((preset) => (
          <button
            key={preset.kind}
            type="button"
            className={"ftool" + (tool === preset.kind ? " on" : "")}
            aria-pressed={tool === preset.kind}
            onClick={() => onTool(preset.kind)}
          >
            <Icon name={preset.icon} size={16} />
            {preset.label}
          </button>
        ))}
      </div>
      <div className="fs-l">Signer</div>
      <div className="chips">
        {signers.map((signer) => {
          const on = signer.id === activeSignerId;
          const colour = signerColour(allSigners.findIndex((item) => item.id === signer.id));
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
            </button>
          );
        })}
      </div>
      <SignatureRuleNote />
      {gaps.length > 0 ? (
        <p className="foot-note esg-amber">
          {"Still needs a signature: " + gaps.join("; ")}
        </p>
      ) : (
        <p className="foot-note esg-green">
          Every signer has a signature field in each document they sign.
        </p>
      )}
      {problems.map((problem, index) => (
        <p key={problem.code + index} className="foot-note esg-amber">
          {problem.message}
        </p>
      ))}
    </Card>
  );
}
