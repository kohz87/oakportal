import { Card, Field, TextInput } from "@/components/ui";
import { joinNames } from "@/lib/labels/join-names";
import { signerEmailProblems } from "../_lib/signer-email-problems";
import type { SignPlan } from "../_lib/use-sign-plans";

export interface SignersToCheckProps {
  plan: Pick<SignPlan, "signers" | "documents">;
  /** They sign in the order shown, so each has a number. */
  inTurn: boolean;
  onEmail: (key: string, email: string) => void;
}

// The people the documents name to sign, what they are and which documents, each with the email from their record in a box to check.
export function SignersToCheck({ plan, inTurn, onEmail }: SignersToCheckProps) {
  const problems = signerEmailProblems(plan.signers);
  const toSign = plan.documents.filter(({ toRead }) => !toRead);
  const documentsOf = (ids: readonly string[]) => (toSign.length > 1 && ids.length === toSign.length ? "all documents" : joinNames(toSign.filter(({ id }) => ids.includes(id)).map(({ name }) => name)));
  return (
    <Card title="Who signs" subtitle={plan.signers.length === 0 ? undefined : "Taken from the documents. Check the email addresses."}>
      {plan.signers.length === 0 ? <p className="mut">Nobody was found in these documents.</p> : null}
      <div className="list">
        {plan.signers.map(({ key, name, role, email, documentIds }, index) => (
          <div key={key} className="li sign-person">
            <span className="a">
              <b>{(inTurn && plan.signers.length > 1 ? index + 1 + ". " : "") + name}</b>
              <span>{role + " · signs " + documentsOf(documentIds)}</span>
            </span>
            <Field label="Email">
              <TextInput type="email" autoComplete="off" value={email} maxLength={254} aria-label={"Email of " + name} aria-invalid={problems[key] ? true : undefined} onChange={(event) => onEmail(key, event.target.value)} />
              {problems[key] ? (
                <span className="form-error" role="status">
                  {problems[key]}
                </span>
              ) : null}
            </Field>
          </div>
        ))}
      </div>
    </Card>
  );
}
