// The masked ID number: the stored prefix, dots and the last four characters. What screens show and what is stored with a generated
// document; only the printed document itself carries the full number (see src/server/generation/id-numbers).
export function maskedId(prefix: string | null, last4: string | null): string | null {
  if (last4 === null || last4 === "") return null;
  return (prefix ?? "") + "••••" + last4;
}
