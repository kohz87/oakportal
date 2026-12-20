import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";

// A number box: blank reads as null, anything not a number reads as NaN so the schema refuses it.
export function readNumber(formData: FormData, name: string): number | null {
  const raw = readText(formData, name).trim();
  if (raw === "") return null;
  return Number(raw);
}
