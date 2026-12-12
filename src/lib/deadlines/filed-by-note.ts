// The proof note stored when a deadline is marked filed: it says first when the client or an outside firm filed it.
export function filedByNote(
  filingResponsibility: string | null,
  filingProviderName: string | null,
  proofNote: string | undefined,
): string | null {
  let lead: string | null = null;
  if (filingResponsibility === "CLIENT") {
    lead = "Filed by the client.";
  } else if (filingResponsibility === "EXTERNAL_PROVIDER") {
    lead = filingProviderName ? "Filed by an outside firm (" + filingProviderName + ")." : "Filed by an outside firm.";
  }
  if (lead === null) return proofNote ?? null;
  return proofNote ? lead + " " + proofNote : lead;
}
