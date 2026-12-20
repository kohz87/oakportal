// Checks a typed email address: one "@", no spaces, a dot after it, at most 254 characters. Blank text is not checked here.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function checkEmail(text: string): string | null {
  const value = text.trim();
  if (value === "") return null;
  if (value.length > 254 || !EMAIL.test(value)) return "Enter a valid email address.";
  return null;
}
