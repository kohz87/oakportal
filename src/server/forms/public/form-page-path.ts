import type { FormNoticeCode } from "./form-notice-code";

export interface FormPagePathOptions {
  draft?: string | null;
  link?: string | null;
  msg?: FormNoticeCode;
  done?: boolean;
}

// The public page for a form, with the query the page reads. Only codes and tokens go into the URL.
export function formPagePath(publicId: string, options: FormPagePathOptions = {}): string {
  const search = new URLSearchParams();
  if (options.draft) search.set("draft", options.draft);
  if (options.link) search.set("link", options.link);
  if (options.msg) search.set("msg", options.msg);
  if (options.done) search.set("done", "1");
  const query = search.toString();
  return "/f/" + encodeURIComponent(publicId) + (query ? "?" + query : "");
}
