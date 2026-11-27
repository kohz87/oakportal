import { replaceIdNumbers } from "./replace-id-numbers";

// Shows every NRIC/FIN-shaped number in the text the way a contact's ID number is shown (S••••567A): the same maskIdNumber rule,
// built from the first character and the last four. A number after a passport label ("Passport No: X1234567") is masked the same way.
// Text with no such number is returned as it is, and a masked value is not matched again, so masking twice changes nothing.
// Display only: never save the result over a stored value.
export function maskIdText(text: string): string {
  return replaceIdNumbers(text);
}
