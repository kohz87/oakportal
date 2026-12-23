import { createHmac } from "node:crypto";
import { deriveSubkey } from "@/lib/crypto/derive-subkey";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { canonicalJson } from "@/server/rules/canonical-json";

// One part of a seal. The mark is keyed, so that neither an ID number nor a contact's detail can be guessed from it.
export function sealPart(part: string, label: string, value: unknown): DocumentSeal {
  const mark = createHmac("sha256", deriveSubkey("document-seal")).update(part + "\n" + canonicalJson(value ?? null)).digest("base64url");
  return { [part]: { label: label.slice(0, 400), mark } };
}
