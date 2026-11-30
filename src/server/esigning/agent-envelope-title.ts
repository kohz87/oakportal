// The envelope title from its documents, by the same rule the wizard uses: "Loan agreement", or "Loan agreement and 2 more".
// The wizard's copy lives under the app folder, which server code must not import, so the rule is repeated here.
export function agentEnvelopeTitle(names: readonly string[]): string {
  if (names.length === 0) return "New envelope";
  const first = (names[0] ?? "").replace(/\.(pdf|docx?|xlsx?|png|jpe?g)$/i, "");
  const extra = names.length - 1;
  return extra <= 0 ? first : first + " and " + extra + " more";
}
