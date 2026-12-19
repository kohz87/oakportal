"use client";

import type { ReactNode } from "react";
import { Button, Card, Icon } from "@/components/ui";
import { AI_MAKE_DEFAULT_HINT, AI_NEEDS_DEFAULT_CLAUSE } from "@/lib/ai/ai-needs-default-text";
import { FIELD_PRESETS } from "../_lib/field-presets";
import { signerFieldSummary } from "../_lib/signer-field-summary";
import { countNoun } from "@/lib/labels/count-noun";
import { signerColour } from "../_lib/signer-colour";
import type { FieldKind, WizardField, WizardSigner } from "../_lib/wizard-types";
import { colourVar } from "./colour-var";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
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
  // Undo, Redo and Stop.
  actions: ReactNode;
  autoPlacing: boolean;
  busy: boolean;
  onAutoPlace: () => void;
  // What auto-place is doing or last did (StepFields announces it to screen readers). It changes only on a button press, never during a drag.
  notice: string | null;
  // An AI connector is set up, so auto-place sends it the page text.
  aiOn: boolean;
  // Several AI connectors are switched on and none is the default, so the standard placement is used until one is chosen.
  aiNeedsDefault?: boolean;
  // The person may open Setup, so the line says where; otherwise it says to ask an administrator.
  canSetUpConnectors?: boolean;
}

// The sticky field tool: auto-place, or pick a field and a signer and click on the page. Its height holds while a field is dragged: overlaps and server problems are in FieldToolsNotes.
export function FieldToolsCard(props: FieldToolsCardProps) {
  const { tool, onTool, signers, activeSignerId, onActive, fields } = props;
  const { actions, autoPlacing, busy, onAutoPlace, notice, aiOn, aiNeedsDefault, canSetUpConnectors = false } = props;
  // With no connector, a result line repeats the standing note, so it replaces it. What the AI is sent stays in view. "Placing…" is not a result.
  const resultShown = !aiOn && !!notice && !autoPlacing;
  return (
    <Card title="Place fields" className="esg-tools-card">
      {actions}
      <Button
        icon="spark"
        className="esg-auto-place"
        disabled={busy}
        onClick={onAutoPlace}
        aria-describedby={resultShown ? undefined : "esg-auto-place-about"}
      >
        {autoPlacing ? "Placing…" : "Auto-place signature block"}
      </Button>
      {resultShown ? null : (
        <p id="esg-auto-place-about" className="foot-note">
          {aiOn
            ? "Uses your AI connector: sends page text and signer names"
            : aiNeedsDefault
              ? AI_NEEDS_DEFAULT_CLAUSE + ", so the standard placement is used. " +
                (canSetUpConnectors ? AI_MAKE_DEFAULT_HINT.slice(0, -1) : "Ask an administrator to choose the default")
              : "No AI connector is set up, so the standard placement is used"}
        </p>
      )}
      {notice ? <p className="foot-note">{notice}</p> : null}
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
      <KeyboardShortcuts />
    </Card>
  );
}
