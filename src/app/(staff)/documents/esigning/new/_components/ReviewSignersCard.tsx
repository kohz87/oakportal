"use client";

import { countNoun } from "@/lib/labels/count-noun";
import { Card } from "@/components/ui";
import { signerColour } from "../_lib/signer-colour";
import type { WizardState } from "../_lib/wizard-types";
import { SignerChip } from "./SignerChip";

const ORDER_TEXT: Record<WizardState["order"], string> = {
  Parallel: "Everyone at once",
  Sequential: "One by one, in this order",
  Groups: "Group by group",
};

// The signers as they will be sent, with the number of fields each one has. Groups get a heading each.
export function ReviewSignersCard({ state }: { state: WizardState }) {
  return (
    <Card title="Signers" subtitle={ORDER_TEXT[state.order]}>
      <div className="list">
        {state.signers.map((signer, index) => {
          const startsGroup = state.order === "Groups" && (index === 0 || state.signers[index - 1].group !== signer.group);
          const fieldCount = state.fields.filter((field) => field.signerId === signer.id).length;
          return (
            <div key={signer.id} className="esg-contents">
              {startsGroup ? <div className="grp-h">{"Group " + signer.group}</div> : null}
              <div className="li">
                <span className="a">
                  <SignerChip name={signer.name} colour={signerColour(index)} />
                  <span>{signer.role + " · " + (state.delivery.method === "link" ? "link you share" : signer.email || "No email address: add one before sending") + " · " + countNoun(fieldCount, "field")}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
