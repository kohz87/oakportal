"use client";

import { Button, Card, Pill } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { SendProblem } from "../actions/send-problem";
import { signerColour } from "../_lib/signer-colour";
import { signerFieldSummary } from "../_lib/signer-field-summary";
import { signerReadiness } from "../_lib/signer-readiness";
import type { WizardState } from "../_lib/wizard-types";
import { SignerChip } from "./SignerChip";

const ORDER_TEXT: Record<WizardState["order"], string> = {
  Parallel: "Everyone at once",
  Sequential: "One by one, in this order",
  Groups: "Group by group",
};

export interface ReviewSignersCardProps {
  state: WizardState;
  problems: SendProblem[];
  // Takes the person to where this signer's first gap is fixed.
  onFix: (signerId: string) => void;
}

// The signers as they will be sent: one row each with the number of fields, and Ready or what is missing. Groups get a
// heading each.
export function ReviewSignersCard({ state, problems, onFix }: ReviewSignersCardProps) {
  return (
    <Card title="Signers" subtitle={ORDER_TEXT[state.order]}>
      <div className="list">
        {state.signers.map((signer, index) => {
          const startsGroup = state.order === "Groups" && (index === 0 || state.signers[index - 1].group !== signer.group);
          const missing = signerReadiness(signer.id, state.fields, problems);
          return (
            <div key={signer.id} className="esg-contents">
              {startsGroup ? <div className="grp-h">{"Group " + signer.group}</div> : null}
              <div className="li">
                <span className="a">
                  <b>
                    <SignerChip name={signer.name} colour={signerColour(index)} />
                    {" – " + countNoun(signerFieldSummary(state.fields, signer.id).count, "field")}
                  </b>
                  {missing.map((line) => (
                    <span key={line} className="esg-amber">
                      {line}
                    </span>
                  ))}
                </span>
                {missing.length === 0 ? (
                  <Pill tone="green">Ready</Pill>
                ) : (
                  <Button size="sm" aria-label={"Fix " + signer.name} onClick={() => onFix(signer.id)}>
                    Fix
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
