import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { keyWords } from "./key-words";
import { PROPOSAL_KEYS, type KeyForm } from "./proposal-keys";
import type { RefKind } from "./ref-kind";

// The record kinds a delete proposal names, as links.
const DELETE_REFS: Record<string, RefKind> = { company: "company", vault: "document", template: "template", partial: "partial" };

export interface KeyLook {
  label: string;
  form: KeyForm | "unknown";
}

// The label and the form of one key. In a delete proposal "id" is the record of the kind named beside it.
export function keyLook(op: string | null, key: string, siblings: Record<string, unknown>): KeyLook {
  if (op === "deleteRecord" && key === "id" && typeof siblings.kind === "string" && Object.hasOwn(DELETE_REFS, siblings.kind)) {
    return { label: "Record", form: { ref: DELETE_REFS[siblings.kind]! } };
  }
  if (Object.hasOwn(PROPOSAL_KEYS, key)) return PROPOSAL_KEYS[key]!;
  return { label: maskIdText(keyWords(key)), form: "unknown" };
}
