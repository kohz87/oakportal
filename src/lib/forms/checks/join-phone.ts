// Joins a country code and a phone number into the stored answer, "+65 91234567". A blank number gives blank text.
export function joinPhone(code: string, number: string): string {
  const digits = number.trim();
  if (digits === "") return "";
  // An autofilled number that already has its own code is kept as it is.
  if (digits.startsWith("+")) return digits;
  return code.trim() + " " + digits;
}
