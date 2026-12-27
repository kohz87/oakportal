import { fieldLabel } from "@/lib/labels/field-label";
import { ownValue } from "@/lib/own-value";
import { missingKeyLabel } from "./missing-key-label";

// The names of the details left blank in a document, in words, for the notice that says so: "Director address, Shareholder ID number". Empty when there are none. names: what somebody called the fields they made, by key.
export function leftBlankText(keys: readonly string[], names: Readonly<Record<string, string>> = {}): string {
  return [...new Set(keys.map((key) => ownValue(names, key) ?? missingKeyLabel(key.replace(/^item\./, "").replace(/\.phoneAfterEmail$/, ".phone"), fieldLabel)))].join(", ");
}
