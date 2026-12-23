"use client";

import { Button, Card, Pill, SelectInput } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { signerEmailProblems } from "../_lib/signer-email-problems";
import type { useSignPlans } from "../_lib/use-sign-plans";
import type { SigningChoices } from "../_lib/wizard-types";
import { SignMessageCard } from "./SignMessageCard";
import { SignersToCheck } from "./SignersToCheck";

export interface SignStepProps {
  companies: readonly { id: string; name: string }[];
  /** The company on the screen. */
  companyId: string;
  onCompany: (id: string) => void;
  plans: ReturnType<typeof useSignPlans>;
  choices: SigningChoices;
  onChoices: (choices: SigningChoices) => void;
  /** Makes the drafts and their envelopes and leaves them unsent, to finish there. */
  onOpenInEsigning: () => void;
  /** Some company is still being read, so nothing can be handed over yet. */
  loading: boolean;
  busy: boolean;
}

// Step 3: who signs one company's documents, with their emails to check, and the message that goes with the link. What this page cannot settle is said, with the way to e-signing.
export function SignStep({ companies, companyId, onCompany, plans, choices, onChoices, onOpenInEsigning, loading, busy }: SignStepProps) {
  const stateOf = (id: string): "open" | "done" | null => {
    const plan = plans.planOf(id);
    if (!plan) return null;
    return plan.problems.length > 0 || plan.signers.length === 0 || Object.keys(signerEmailProblems(plan.signers)).length > 0 ? "open" : "done";
  };
  const plan = plans.planOf(companyId);
  const failed = plans.failed;
  const here = stateOf(companyId);
  return (
    <div className="fill-step" inert={busy}>
      {companies.length > 1 ? (
        <div className="doc-switch">
          <span className={cx("doc-pick", here && "doc-pick-" + here)}>
            <SelectInput
              aria-label="Company"
              value={companyId}
              options={companies.map(({ id, name }) => ({ value: id, label: name + { open: " · Check", done: " · ✓ Ready", none: "" }[stateOf(id) ?? "none"] }))}
              onChange={(event) => onCompany(event.target.value)}
            />
          </span>
        </div>
      ) : null}
      {failed ? (
        <div className="li boxed" role="alert">
          <span className="a form-error">{(companies.length > 1 ? (companies.find(({ id }) => id === failed.companyId)?.name ?? "") + ": " : "") + failed.error}</span>
          <Button size="sm" onClick={plans.retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {plan && plan.problems.length > 0 ? (
        <div className="li boxed billing-banner" role="status">
          <span className="a">
            <b>This envelope has to be finished in e-signing</b>
            {plan.problems.map((problem) => (
              <span key={problem}>{problem}</span>
            ))}
          </span>
          <Button size="sm" disabled={loading} onClick={onOpenInEsigning}>
            Open in e-signing
          </Button>
        </div>
      ) : null}
      {plan ? (
        <div className="sign-step">
          <div className="gen-main">
            <SignersToCheck plan={plan} inTurn={choices.inTurn} onEmail={(key, email) => plans.setEmail(companyId, key, email)} />
            <Card title="Documents">
              <div className="list">
                {plan.documents.map(({ id, name, toRead }) => (
                  <div key={id} className="li">
                    <span className="a">
                      <b>{name}</b>
                      {plan.word.includes(id) ? <span>From a Word file, so its place to sign is not known here. To have it signed, open in e-signing.</span> : null}
                    </span>
                    <Pill tone={toRead ? "grey" : "green"}>{toRead ? "To read" : "To sign"}</Pill>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <SignMessageCard choices={choices} onChoices={onChoices} onOpenInEsigning={onOpenInEsigning} loading={loading} />
        </div>
      ) : failed ? null : (
        <p className="sub" role="status">
          Finding who signs…
        </p>
      )}
    </div>
  );
}
