import { buildFormDraftCookie } from "./build-form-draft-cookie";

// The cookie to send with a form post's redirect: a Continue or Back (or a Submit that sent the person on to a page that appeared) remembers its draft (so the browser's Back button to the
// first page, whose address has no draft, still finds it); a finished response forgets it. Null leaves the cookie alone.
export function draftCookieForRedirect(location: string, publicId: string, isStep: boolean): string | null {
  const search = new URL(location, "http://form.local").searchParams;
  if (search.get("done") === "1") return buildFormDraftCookie(publicId, null);
  const draft = search.get("draft");
  return (isStep || search.get("step") === "1") && draft ? buildFormDraftCookie(publicId, draft) : null;
}
