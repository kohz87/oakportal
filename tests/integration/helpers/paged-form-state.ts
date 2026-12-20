import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { parseFormNotice } from "@/server/forms/public/parse-form-notice";

// The page state the public form shows at an address the person was sent to.
export async function state(made: { workspaceId: string; formId: string }, url: URL) {
  const result = await loadFormPageState({ workspaceId: made.workspaceId, formId: made.formId, draft: url.searchParams.get("draft"), link: null, done: false, msg: parseFormNotice(url.searchParams.get("msg") ?? undefined), bad: url.searchParams.get("bad") ?? undefined, page: url.searchParams.get("page"), review: url.searchParams.get("review") === "1" });
  if (result.kind !== "form") throw new Error("not a form: " + result.kind);
  return result.form;
}
