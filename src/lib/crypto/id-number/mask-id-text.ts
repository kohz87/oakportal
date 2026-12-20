import { replaceIdNumbers } from "./replace-id-numbers";

// A PNG body starts iVBORw0KGgo and a JPEG body starts /9j/, so a typed run after the label is not taken for an image.
const IMAGE_DATA_URL = /^\s*data:image\/(?:png;base64,iVBORw0KGgo|jpe?g;base64,\/9j\/)[A-Za-z0-9+/=\r\n]*$/i;

// Shows every NRIC/FIN-shaped number in the text the way a contact's ID number is shown (S••••567A): the same maskIdNumber rule,
// built from the first character and the last four. A number after a passport label ("Passport No: X1234567") is masked the same way.
// Text with no such number is returned as it is, and a masked value is not matched again, so masking twice changes nothing.
// Display only: never save the result over a stored value.
export function maskIdText(text: string): string {
  // A drawn signature is one long base64 string; a run in it that looks like an ID number is chance, and masking would corrupt the
  // image. Only a whole text that is exactly an image data URL is left alone: any other words around "data:image/" are masked.
  if (IMAGE_DATA_URL.test(text)) return text;
  return replaceIdNumbers(text);
}
