// The signature rule, said on the documents step and the fields step before the person reaches Review.
export function SignatureRuleNote() {
  return (
    <p className="foot-note">
      Every signer assigned to a document needs a Signature field on it. A document that nobody signs cannot be included yet. Initials are added to a
      signature, never instead of one.
    </p>
  );
}
