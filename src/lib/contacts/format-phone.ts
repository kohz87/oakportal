// One way to show a phone number: a Singapore number (8 digits starting 3, 6, 8 or 9, with or without +65 or 65) reads
// "+65 8849 5113"; any other number is shown as typed with its spaces tidied. A blank value gives "".
export function formatPhone(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  const digits = text.replace(/\D/g, "");
  let local: string | null = null;
  if (text.startsWith("+")) local = digits.startsWith("65") ? digits.slice(2) : null;
  else if (digits.length === 10 && digits.startsWith("65")) local = digits.slice(2);
  else if (digits.length === 8) local = digits;
  if (local && /^[3689]\d{7}$/.test(local)) return "+65 " + local.slice(0, 4) + " " + local.slice(4);
  return text.replace(/\s+/g, " ");
}
