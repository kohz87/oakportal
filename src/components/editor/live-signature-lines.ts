import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { roleField } from "@/lib/live-doc/role-field";
import { copyOwner } from "@/lib/live-doc/people/copy-owner";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import type { SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { signatureLines } from "@/lib/templates/signatures/signature-lines";
import type { SignatureShown } from "./live-signature-node";

// The lines of a signature block of a made document as the editor draws them, the same as they print (signatures/signature-lines.ts): who signs is the person whose
// copy the block stands in. A value is marked as filled in; a field without one shows its name, marked too.
export function liveSignatureLines(state: LiveState, sectionId: string | null, attrs: SignatureAttrs): SignatureShown["signLines"] {
  const name = (sectionId !== null && copyOwner(state, sectionId)?.person.fields.name?.value) || "";
  let blank = false;
  let filled = false;
  const says = attrs.role.replace(FIELD_TOKEN, (_token, key: string) => {
    const field = readLiveField(state, roleField(state, sectionId, key));
    if (field?.value.trim()) {
      filled = true;
      return field.value;
    }
    // A detail that may be empty prints nothing.
    if (field?.mayBeBlank) return "";
    blank = true;
    return field?.label ?? key;
  });
  return signatureLines(attrs, name, says).map(({ field, text, fill }) => ({ text: text + fill, mark: field === "role" && blank ? "blank" : (field === "role" && filled) || (field === "name" && name) ? "filled" : null }));
}
