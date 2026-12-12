// The signature rule, said on the documents step and the fields step before the person reaches Review.
export function SignatureRuleNote() {
  return (
    <p className="foot-note">
      Every signer needs at least one Signature field, and every document needs one. A signer sees and signs only the documents that hold their fields.
      Initials are added to a signature, never instead of one.
    </p>
  );
}
