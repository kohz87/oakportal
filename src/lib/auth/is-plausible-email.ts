// A full email address has something before the @, and a name with a dot and a top part after it ("name@firm.com"). A last
// part of one letter ("a@b.c") is not a real address either. It is a spelling check only; it says nothing about whether the mailbox exists.
const PLAUSIBLE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;

export function isPlausibleEmail(text: string): boolean {
  return PLAUSIBLE.test(text.trim());
}
