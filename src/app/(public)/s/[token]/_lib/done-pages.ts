import { isFieldDone } from "./is-field-done";
import { isFieldNeeded } from "./is-field-needed";
import type { SignField, SigningAnswers } from "./signing-model";

// The pages whose fields are filled: every field the signer must fill, or, on a page with only optional ones, all of them.
export function donePages(fields: SignField[], answers: SigningAnswers): number[] {
  const pages = [...new Set(fields.map((field) => field.page))];
  return pages.filter((page) => {
    const here = fields.filter((field) => field.page === page);
    const needed = here.filter(isFieldNeeded);
    return (needed.length > 0 ? needed : here).every((field) => isFieldDone(field, answers));
  });
}
