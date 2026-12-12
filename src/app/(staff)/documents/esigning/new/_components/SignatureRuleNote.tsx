// The signature rule, said before the person reaches Review: in full where fields are placed, and in one line on the documents step.
export function SignatureRuleNote({ brief = false }: { brief?: boolean }) {
  if (brief) return <p className="foot-note">Every signer and every document needs a Signature field (step 3).</p>;
  return (
    <p className="foot-note">
      Every signer needs at least one Signature field, and every document needs one. A signer sees and signs only the documents that hold their fields.
      Initials are added to a signature, never instead of one.
    </p>
  );
}
