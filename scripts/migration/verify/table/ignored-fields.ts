import type { TableSpec } from "../../migrate/engine/types";

// Target fields compared elsewhere (ID-number ciphertext, file references) or not at all (tokens, update times).
export function ignoredFields(spec: TableSpec, notCompared: ReadonlySet<string>): Set<string> {
  const out = new Set<string>(notCompared);
  out.add("idNumberEncrypted");
  for (const rule of spec.files ?? []) {
    out.add(rule.to);
    if (rule.sha256To) out.add(rule.sha256To);
  }
  return out;
}
