// Checks a stored phone value ("+65 91234567", the code included): digits, spaces and + - . ( ), a + only at the start, and
// 6 to 15 digits (the number after a leading country code, else the whole value). Blank text is not checked here.
const PHONE_CHARACTERS = /^\+?[\d\s().-]+$/;

export function checkPhone(text: string): string | null {
  const value = text.trim();
  if (value === "") return null;
  // A stored "+65 1234" is a code and a number: the number alone must be long enough.
  const split = /^\+\d{1,4}\s+(\S.*)$/.exec(value);
  const digits = (split ? split[1]! : value).replace(/\D/g, "").length;
  if (!PHONE_CHARACTERS.test(value) || digits < 6 || digits > 15) return "Enter a phone number with 6 to 15 digits.";
  return null;
}
