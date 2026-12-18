// Whether a signer's email is the signed-in person's own. Their own address is never saved to Contacts as a client contact.
export function isOwnEmail(email: string, myEmail: string): boolean {
  return myEmail !== "" && email.trim().toLowerCase() === myEmail.trim().toLowerCase();
}
