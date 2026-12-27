import { Fragment } from "react";
import Link from "next/link";
import { Button, ButtonLink, ConfirmDialog } from "@/components/ui";
import { isSameName } from "@/lib/contacts/is-same-name";
import type { SamePersonState } from "./use-same-person";

export interface SamePersonQuestionsProps {
  same: SamePersonState;
  /** Only about people of these names; everybody of the company without it. */
  names?: readonly string[];
  /** Also who was said to be one person in the last 30 days, on another screen. */
  isWithEarlier?: boolean;
}

// "The name Mei Tan is here twice: Director, ID ending 567D; Shareholder, no ID number. Same person?" beside a company's people, with the button that says so for good, and Undo after it, which first names the draft envelopes that person signs. Whoever may not edit the company is told who can. Nothing waits for
// an answer.
export function SamePersonQuestions({ same, names, isWithEarlier = false }: SamePersonQuestionsProps) {
  const { known, done, asking, busy, error } = same;
  const isHere = ({ name }: { name: string }) => names === undefined || names.some((one) => isSameName(one, name));
  const questions = known?.questions.filter(isHere) ?? [];
  const joined = [...done, ...(isWithEarlier ? (known?.joined ?? []).filter(({ joinId }) => !done.some((one) => one.joinId === joinId)) : [])].filter(isHere);
  if (questions.length + joined.length === 0 && !error) return null;
  return (
    <div className="list" role="group" aria-label="People with one name">
      {questions.map((question) => {
        const [mayAnswer, one] = [known!.mayJoin && (question.hasContact || known!.mayMakeContact), question.isCompany ? "company" : "person"];
        return (
          <div key={question.keys.join()} className="li boxed billing-banner same-person">
            <span className="a">
              <b>{question.text + " Same " + one + "?"}</b>
              <span>
                {question.mergeOnly
                  ? "Each has a contact of their own. If they are one " + one + ", merge the two contacts."
                  : mayAnswer
                    ? "Yes holds for every document and envelope from now on, and can be undone."
                    : "Somebody who may edit companies" + (known!.mayJoin ? " and add contacts" : "") + " can say so. Ask an administrator who that is."}
              </span>
            </span>
            {question.mergeOnly ? (
              known!.mayReadContacts ? (
                <ButtonLink size="sm" href="/contacts/duplicates" target="_blank" rel="noopener" prefetch={false} title="Opens in a new tab">
                  Open duplicates
                </ButtonLink>
              ) : null
            ) : mayAnswer ? (
              // Not disabled while it runs: that would drop keyboard focus. A second press is ignored.
              <Button size="sm" aria-label={"Yes, one " + one + ": " + question.name} aria-disabled={busy || undefined} onClick={() => void same.join(question)}>
                {"Yes, one " + one}
              </Button>
            ) : null}
          </div>
        );
      })}
      {joined.map(({ joinId, name }) => (
        <div key={joinId} className="li same-person" role="status">
          <span className="a">
            <span>{"The two entries of " + name + " are one now."}</span>
          </span>
          <Button size="sm" variant="ghost" aria-label={"Undo: " + name} aria-disabled={busy || undefined} onClick={() => void same.undo(joinId)}>
            Undo
          </Button>
        </div>
      ))}
      {asking ? (
        <ConfirmDialog open title={"Make " + asking.name + " two people again?"} confirmLabel="Undo" onCancel={same.cancelUndo} onConfirm={() => void same.undo(asking.joinId, true)}>
          <p>
            {asking.drafts.length + (asking.drafts.length === 1 ? " draft envelope was" : " draft envelopes were") + " made while they were one. The signers there stay as they are, so look who signs" + (asking.drafts[0]!.id ? ": " : ".")}
            {asking.drafts[0]!.id
              ? asking.drafts.map(({ id, title }, at) => (
                  <Fragment key={id}>
                    {at > 0 ? ", " : ""}
                    <Link href={"/documents/esigning/new?envelope=" + encodeURIComponent(id)} target="_blank" rel="noopener" prefetch={false} title="Opens in a new tab">
                      {title}
                    </Link>
                  </Fragment>
                ))
              : null}
          </p>
        </ConfirmDialog>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}