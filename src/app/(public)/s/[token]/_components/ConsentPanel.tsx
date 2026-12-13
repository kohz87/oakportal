"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui";
import { DeclineDialog } from "./DeclineDialog";

// The step before signing: which documents, what agreeing means, a tick that enables Continue, and the way to decline.
// The consent wording is shown unchanged, because it is what the signer's agreement is recorded against.
export function ConsentPanel({ token, documents, consentText }: { token: string; documents: string[]; consentText: string }) {
  const [agreed, setAgreed] = useState(false);
  const [declining, setDeclining] = useState(false);
  // False in the server's page and until it has come to life: a tick made before then would be forgotten.
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  return (
    <section className="card sgn-consent">
      <h2>Before you sign</h2>
      <div>
        <span className="foot-note">{documents.length === 1 ? "You are asked to sign this document:" : "You are asked to sign these documents:"}</span>
        <ul>
          {documents.map((name, index) => (
            <li key={index}>{name}</li>
          ))}
        </ul>
      </div>
      <p className="auth-sub">{consentText}</p>
      <p className="auth-sub">You can decline at any time. Declining stops the envelope for everyone.</p>
      <form method="post" action={"/s/" + encodeURIComponent(token) + "/consent"} className="auth-f">
        <label className="field">
          <input type="checkbox" disabled={!ready} checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />I agree
        </label>
        <Button type="submit" variant="primary" disabled={!agreed}>
          Continue
        </Button>
      </form>
      <div className="acts sgn-again">
        <Button onClick={() => setDeclining(true)}>Decline to sign</Button>
      </div>
      {declining ? <DeclineDialog token={token} onClose={() => setDeclining(false)} onSubmitting={() => undefined} /> : null}
    </section>
  );
}
