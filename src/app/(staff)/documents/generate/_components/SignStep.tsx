"use client";

import { Button, Card, Pill, SelectInput, TogglePill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { countNoun } from "@/lib/labels/count-noun";
import type { DocumentView } from "../_lib/document-view";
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
  /** The name a document of the company on the screen goes out under, and whether this person had it on the screen. */
  about: (templateId: string) => { title: string; view: DocumentView["view"] } | null;
  choices: SigningChoices;
  onChoices: (choices: SigningChoices) => void;
  /** Makes the drafts and their envelopes and leaves them unsent, to finish there. */
  onOpenInEsigning: () => void;
  /** The companies whose envelope is finished in e-signing while the others are sent. */
  held: readonly string[];
  onHold: (companyId: string, held: boolean) => void;
  /** Some company is still being read, so nothing can be handed over yet. */
  loading: boolean;
  busy: boolean;
}

// Step 3: who signs one company's documents, with their emails to check, and the message that goes with the link. What this page cannot settle is said, with the way to e-signing: with several companies only the one on the screen goes that way.
export function SignStep({ companies, companyId, onCompany, plans, about, choices, onChoices, onOpenInEsigning, held, onHold, loading, busy }: SignStepProps) {
  const stateOf = (id: string): "open" | "done" | null => {
    const plan = plans.planOf(id);
    if (!plan) return null;
    return plan.problems.length > 0 || plan.signers.length === 0 || Object.keys(signerEmailProblems(plan.signers)).length > 0 ? "open" : "done";
  };
  const plan = plans.planOf(companyId);
  const failed = plans.failed;
  const several = companies.length > 1;
  const here = stateOf(companyId);
  return (
    <div className="fill-step" inert={busy}>
      <h2 className="sr-only">Send for signing</h2>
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
          {several ? null : (
            <Button size="sm" disabled={loading} onClick={onOpenInEsigning}>
              Open in e-signing
            </Button>
          )}
        </div>
      ) : null}
      {plan ? (
        <div className="sign-step">
          <div className="gen-main">
            <SignersToCheck plan={plan} inTurn={choices.inTurn} onEmail={(key, email) => plans.setEmail(companyId, key, email)} />
            <Card title="Documents">
              <div className="list">
                {plan.documents.map(({ id, name, toRead, typedLines = 0 }) => (
                  <div key={id} className="li sent-row">
                    <span className="a">
                      <b>{name}</b>
                      {about(id) ? <span>{"Goes out as " + about(id)!.title}</span> : null}
                      {toRead && typedLines > 0 ? <span>{"Nobody signs this one, but it has " + countNoun(typedLines, "signature line")}</span> : null}
                      {plan.word.includes(id) ? (
                        <TogglePill
                          label="Only to read"
                          description={"From a Word file, so its place to sign is not known here. Tick this if nobody has to sign it" + (several ? ", for every company." : ".")}
                          checked={plans.onlyToRead.includes(id)}
                          onChange={(on) => plans.setToRead(id, on)}
                        />
                      ) : null}
                    </span>
                    <span className="acts">
                      {about(id)?.view === "seen" ? null : <Pill tone="amber">{about(id)?.view === "new" ? "Not opened yet" : "Changed since you saw it"}</Pill>}
                      <Pill tone={plan.word.includes(id) && !toRead ? "amber" : "grey"}>{toRead ? "To read" : plan.word.includes(id) ? "To decide" : "To sign"}</Pill>
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <SignMessageCard choices={choices} onChoices={onChoices} onOpenInEsigning={onOpenInEsigning} held={several ? held.includes(companyId) : null} onHold={(on) => onHold(companyId, on)} loading={loading} />
        </div>
      ) : failed ? null : (
        <p className="sub" role="status">
          Finding who signs…
        </p>
      )}
    </div>
  );
}
