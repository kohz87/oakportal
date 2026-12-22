import { maskIdValue } from "@/lib/crypto/id-number/mask-id-value";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { listOwnIds } from "./list-own-ids";
import type { LiveDocument } from "./live-document";
import { readLiveField } from "./read-live-field";
import { setField } from "./set-field";

// The full ID numbers typed for one document, by the idKey ("typed:<id>") its masked values carry.
export type TypedIds = Readonly<Record<string, string>>;

// The document with every ID number a person typed masked, as it is stored, and the numbers themselves, which are kept on the batch item and
// printed from there. known holds those kept before: the same number keeps its key.
export function maskTypedIds(live: LiveDocument, known: TypedIds, newId: () => string): { live: LiveDocument; typedIds: TypedIds } {
  const typedIds: Record<string, string> = { ...known };
  let { state } = live;
  for (const { attrs, value, idKey } of listOwnIds(state)) {
    if (idKey !== null || value.trim() === "" || isMaskedId(value)) continue;
    const key = Object.keys(typedIds).find((one) => typedIds[one] === value) ?? "typed:" + newId();
    typedIds[key] = value;
    const { source } = readLiveField(state, attrs)!;
    const { sourceNote = null, at = "", byId = null } = attrs.person ? {} : state.fields[attrs.key]!;
    state = setField(state, attrs, { value: maskIdValue(value), source, sourceNote, idKey: key, at, byId });
  }
  return { live: { doc: live.doc, state }, typedIds };
}
