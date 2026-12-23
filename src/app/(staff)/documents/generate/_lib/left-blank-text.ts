import { fieldLabel } from "@/lib/labels/field-label";
import { missingKeyLabel } from "./missing-key-label";

// The names of the details left blank in a document, in words, for the notice that says so: "Director address, Shareholder ID number". Empty when there are none.
export function leftBlankText(keys: readonly string[]): string {
  return [...new Set(keys.map((key) => missingKeyLabel(key.replace(/^item\./, "").replace(/\.phoneAfterEmail$/, ".phone"), fieldLabel)))].join(", ");
}
