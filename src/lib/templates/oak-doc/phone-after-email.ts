// A phone number as it stands right after an email: " / +65 6000 0000", without the stroke when there is no email.
export function phoneAfterEmail(email: string, phone: string): string {
  const number = phone.trim();
  return number && email.trim() ? " / " + number : number;
}
