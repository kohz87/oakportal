import { resolvedIds } from "./resolved-ids.mjs";

// Which record kind a dynamic segment belongs to, by the start of the path. Unknown prefixes use "sample".
const KINDS = [
  ["/companies/", "company"],
  ["/contacts/", "contact"],
  ["/tasks/", "task"],
  ["/pipelines/", "pipeline"],
  ["/setup/rules/", "rule"],
  ["/documents/vault/", "vault"],
  ["/documents/generated/", "generated"],
  ["/documents/esigning/", "envelope"],
  ["/documents/forms/", "form"],
  ["/setup/templates/", "template"],
  ["/setup/partials/", "partial"],
];

// Dynamic segments such as [id] are replaced with ids resolved at run time (see resolve-ids.mjs).
export function concretePath(path) {
  const kind = KINDS.find(([prefix]) => path.startsWith(prefix));
  const id = (kind && (resolvedIds[kind[1]] || process.env["CHECK_" + kind[1].toUpperCase() + "_ID"])) || "sample";
  return path.replace(/\[[^\]]+\]/g, id);
}
