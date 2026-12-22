import { resolvedIds } from "./resolved-ids.mjs";

// Which record kind a dynamic segment belongs to, by the start of the path. Unknown prefixes use "sample".
const KINDS = [
  ["/companies/", "company"],
  ["/contacts/", "contact"],
  ["/money/agreements/", "agreement"],
  ["/tasks/", "task"],
  ["/pipelines/", "pipeline"],
  ["/automations/", "automation"],
  ["/setup/rules/", "rule"],
  ["/documents/vault/", "vault"],
  ["/documents/generated/", "generated"],
  ["/documents/esigning/", "envelope"],
  ["/documents/forms/", "form"],
  ["/setup/templates/", "template"],
  ["/setup/partials/", "partial"],
  ["/preview/request/", "request"],
  ["/preview/envelope/", "envelope"],
  ["/preview/form/", "form"],
];

// Dynamic segments such as [id] are replaced with ids resolved at run time (see resolve-ids.mjs).
export function concretePath(path) {
  const kind = KINDS.find(([prefix]) => path.startsWith(prefix));
  const id = (kind && (resolvedIds[kind[1]] || process.env["CHECK_" + kind[1].toUpperCase() + "_ID"])) || "sample";
  // A form's response or draft id belongs to the form that holds it, which may not be the first form listed.
  const holder = /\/(responses|drafts)\/\[/.exec(path)?.[1] === "drafts" ? "form_draft" : "form_response";
  const formId = (/\/(responses|drafts)\/\[/.test(path) && resolvedIds[holder]) || id;
  const child = (/\/drafts\/\[/.test(path) ? resolvedIds.draft : resolvedIds.response) || "sample";
  return path.replace(/\[(\w+)\]/g, (_, name) => (name === "rid" || name === "did" ? child : name === "id" && formId !== id ? formId : id));
}
