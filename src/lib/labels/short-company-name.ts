// A company name for lists and pickers: the standard legal suffix is left off ("Kopi Lane Holdings Pte. Ltd." shows as
// "Kopi Lane Holdings"). Detail pages keep the full name. A name that is only a suffix is returned as it is.
const SUFFIX = /[\s,]+(?:(?:pte\.?\s*|pty\.?\s*|sdn\.?\s*)?(?:ltd|limited|bhd)|private\s+limited|llp|l\.l\.p|llc|inc|corp|corporation)\.?$/i;

export function shortCompanyName(name: string): string {
  const trimmed = name.trim();
  const short = trimmed.replace(SUFFIX, "").trim();
  return short === "" ? trimmed : short;
}
