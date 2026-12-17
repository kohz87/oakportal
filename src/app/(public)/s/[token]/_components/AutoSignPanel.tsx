"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui";

export interface AutoSignView {
  documents: string[];
  signatureCount: number;
  initialsCount: number;
  dateCount: number;
  requiredLeft: number;
  optionalLeft: number;
  consentText: string;
  signature: string;
  initials: string | null;
  /** The initials shown are ones the signer already added, not saved ones. */
  initialsDrawn?: boolean;
}

// The one-press confirm screen: what will be signed, the consent wording, the saved pictures, and one button. Nothing is
// applied until that button is pressed (a plain form post).
export function AutoSignPanel({ token, ...view }: AutoSignView & { token: string }) {
  const [submitting, setSubmitting] = useState(false);
  // False in the server's page and until it has come to life, as the consent panel does.
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  const countOf = (count: number, singular: string, plural: string) => count + " " + (count === 1 ? singular : plural);
  const boxes = view.signatureCount + view.initialsCount;
  const boxSentence = [
    view.signatureCount > 0 ? countOf(view.signatureCount, "signature box", "signature boxes") : null,
    view.initialsCount > 0 ? countOf(view.initialsCount, "initials box", "initials boxes") : null,
  ]
    .filter((part): part is string => part !== null)
    .join(" and ");
  const leftSentence =
    view.requiredLeft > 0
      ? "Then you fill in " + countOf(view.requiredLeft, "more box", "more boxes") + " on the page."
      : view.optionalLeft > 0
        ? "Optional boxes are left empty. To fill them, sign by hand instead."
        : null;
  return (
    <section className="card sgn-auto">
      <h2>Sign with your saved signature</h2>
      <div>
        <span className="foot-note">{view.documents.length === 1 ? "You are asked to sign this document:" : "You are asked to sign these documents:"}</span>
        <ul>
          {view.documents.map((name, index) => (
            <li key={index}>{name}</li>
          ))}
        </ul>
      </div>
      <p>We will sign {boxSentence}.</p>
      {view.dateCount > 0 ? <p className="foot-note">Date signed boxes are filled with today&apos;s date.</p> : null}
      <div className="sgn-auto-pics">
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from the server */}
          <img className="sgn-pic" src={view.signature} alt="Your saved signature" />
        </figure>
        {view.initials ? (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from the server */}
            <img className="sgn-pic" src={view.initials} alt={view.initialsDrawn ? "Your initials" : "Your saved initials"} />
          </figure>
        ) : null}
      </div>
      <p className="auth-sub">{view.consentText}</p>
      <p className="auth-sub">By pressing the button you agree to this.</p>
      {leftSentence ? <p className="foot-note">{leftSentence}</p> : null}
      <form method="post" action={"/s/" + encodeURIComponent(token) + "/auto-sign"} className="auth-f" onSubmit={() => setSubmitting(true)}>
        <Button type="submit" variant="primary" disabled={!ready || submitting}>
          {submitting ? "Signing…" : boxes === 1 ? "Sign 1 box" : "Sign all " + boxes + " boxes"}
        </Button>
      </form>
      <div className="acts sgn-again">
        <a href={"/s/" + encodeURIComponent(token)}>Sign by hand instead</a>
      </div>
    </section>
  );
}
