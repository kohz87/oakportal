import type { PublicFormField } from "./public-form-view";
import type { PostScope } from "./pages/read-post-scope";

// The questions a post carries: the whole form, the questions of one page, or none (the review step posts only tokens).
export function scopedFieldsOf(scope: PostScope, fields: readonly PublicFormField[]): readonly PublicFormField[] {
  if (scope.kind === "page") return scope.fields;
  return scope.kind === "review" ? [] : fields;
}
