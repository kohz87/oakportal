import { Fragment } from "react";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui";
import { isSameName } from "@/lib/contacts/is-same-name";
import type { SamePersonState } from "./use-same-person";

export interface SamePersonQuestionsProps {
  same: SamePersonState;
  /** Only about people of these names; everybody of the company without it. */
  names?: readonly string[];
  /** Also who was said to be one person in the last 30 days, on another screen. */
  isWithEarlier?: boolean;
}

// "Mei Tan is here twice: Director, and Shareholder recorded by name only. Same person?" beside a company's people, with the button that says so for good, and Undo after it. Whoever may not edit the company is told who can. Nothing waits for
// an answer. Numbers that are not the same are said and not asked. After Undo it names the draft envelopes that now ask who signs the second block.
export function SamePersonQuestions({ same, names, isWithEarlier = false }: SamePersonQuestionsProps) {
  const { known, done, parted, busy, error } = same;
  const isHere = ({ name }: { name: string }) => names === undefined || names.some((one) => isSameName(one, name));
  const questions = known?.questions.filter(isHere) ?? [];
  const joined = [...done, ...(isWithEarlier ? (known?.joined ?? []).filter(({ joinId }) => !done.some((one) => one.joinId === joinId)) : [])].filter(isHere);
  if (questions.length + joined.length === 0 && !parted && !error) return null;
  return (
    <div className="list" role="group" aria-label="People with one name">
      {questions.map((question) => {
        const [mayAnswer, one] = [known!.mayJoin && (question.hasContact || known!.mayMakeContact), question.isCompany ? "company" : "person"];
        return (
          <div key={question.keys.join()} className="li boxed billing-banner same-person">
            <span className="a">
              <b>{question.text + (question.notSame ? "" : " Same " + one + "?")}</b>
              <span>
                {question.notSame
                  ? "If they are one " + one + ", correct the wrong number on the company's page first."
                  : question.mergeOnly
                  ? "Each has a contact of their own. If they are one " + one + ", merge the two contacts."
                  : mayAnswer
                    ? "Yes holds for every document and envelope from now on, and can be undone."
                    : "Somebody who may edit companies" + (known!.mayJoin ? " and add contacts" : "") + " can say so. Ask an administrator who that is."}
              </span>
            </span>
            {question.notSame ? null : question.mergeOnly ? (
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
      {parted ? (
        <div className="li same-person" role="status">
          <span className="a">
            <span>
              {parted.draftCount === 1 ? "One draft envelope has one signer for both entries of " + parted.name + ". It asks" : parted.draftCount + " draft envelopes have one signer for both entries of " + parted.name + ". Each asks"}
              {" who signs the second block before it is sent" + (parted.drafts.length > 0 ? ": " : ".")}
              {parted.drafts.map(({ id, title }, at) => (
                <Fragment key={id}>
                  {at > 0 ? ", " : ""}
                  <Link href={"/documents/esigning/new?envelope=" + encodeURIComponent(id)} target="_blank" rel="noopener" prefetch={false} title="Opens in a new tab">
                    {title}
                  </Link>
                </Fragment>
              ))}
            </span>
          </span>
        </div>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
