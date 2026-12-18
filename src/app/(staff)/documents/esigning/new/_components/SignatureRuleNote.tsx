// The signature rule in one line on the documents step. Where fields are placed, the tabs and signer chips show what is missing.
export function SignatureRuleNote({ brief = false }: { brief?: boolean }) {
  return brief ? <p className="foot-note">Every signer and every document needs a Signature field (step 3).</p> : null;
}
