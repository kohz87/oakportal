import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { roleField } from "@/lib/live-doc/role-field";
import { copyOwner } from "@/lib/live-doc/people/copy-owner";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import type { SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SignatureShown } from "./live-signature-node";

// The lines of a signature block of a made document as the editor draws them (render-signature.ts prints them): who signs is the person whose
// copy the block stands in. A field without a value shows its name, marked.
export function signatureLines(state: LiveState, sectionId: string | null, { role, fields }: SignatureAttrs): SignatureShown["signLines"] {
  const name = (sectionId !== null && copyOwner(state, sectionId)?.person.fields.name?.value) || "";
  let blank = false;
  const says = role.replace(FIELD_TOKEN, (_token, key: string) => {
    const field = readLiveField(state, roleField(state, sectionId, key));
    if (field?.value.trim()) return field.value;
    blank = true;
    return field?.label ?? key;
  });
  return [
    ...(fields.includes("signature") ? [{ text: "Signature", blank: false }] : []),
    ...(fields.includes("name") ? [{ text: name || "Name:", blank: false }] : []),
    ...(says.trim() ? [{ text: says, blank }] : []),
    ...(fields.includes("date") ? [{ text: "Date:", blank: false }] : []),
  ];
}
