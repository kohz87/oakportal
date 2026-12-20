import { isStaticField } from "@/server/forms/public/static-field-types";
import { formString } from "../form-string";
import { withSectionMarkers } from "./with-section-markers";
import type { PublicFormField } from "../public-form-view";

export type PostScope =
  | { kind: "all" }
  | { kind: "page"; pageKey: string | null; keys: string[]; fields: PublicFormField[] }
  | { kind: "review" };

// Which part of the form a post carries. A page post names its page and the questions on it; a forged list can only name
// real questions of this form. Anything else is a whole-form post.
export function readPostScope(form: FormData, fields: readonly PublicFormField[]): PostScope {
  const scope = formString(form, "scope");
  if (scope === "review") return { kind: "review" };
  if (scope !== "page") return { kind: "all" };
  const real = new Set(fields.filter((field) => !isStaticField(field.type)).map((field) => field.key));
  const listed = new Set((formString(form, "pageKeys") ?? "").split(",").map((key) => key.trim()).filter((key) => real.has(key)));
  // A page post never turns into a whole-form post: a page with only text on it, or one whose questions staff have since
  // removed, lists no real question and saves nothing, so the other pages' answers stay.
  const page = formString(form, "page");
  const inOrder = fields.filter((field) => listed.has(field.key));
  // The markers of a repeating section on the page ride along in fields (not in keys) so its entries are read as entries.
  return { kind: "page", pageKey: page ? page : null, keys: inOrder.map((field) => field.key), fields: withSectionMarkers(fields, listed) };
}
