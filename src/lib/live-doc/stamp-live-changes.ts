import type { LiveDocument } from "./live-document";

// The edited document with who and when written on each value that changed; the others keep what was stored. The browser's word for either
// is never taken.
export function stampLiveChanges(before: LiveDocument, after: LiveDocument, by: { at: string; byId: string | null }): LiveDocument {
  const fields = Object.fromEntries(
    Object.entries(after.state.fields).map(([key, field]) => {
      const old = before.state.fields[key]!;
      const same = old.value === field.value && old.source === field.source && old.idKey === field.idKey;
      return [key, same ? old : { ...field, ...by }];
    }),
  );
  return { doc: after.doc, state: { ...after.state, fields } };
}
