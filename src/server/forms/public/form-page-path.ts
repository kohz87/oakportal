import type { FormNoticeCode } from "./form-notice-code";

export interface FormPagePathOptions {
  draft?: string | null;
  link?: string | null;
  msg?: FormNoticeCode;
  done?: boolean;
  /** The receipt token of the response just made, so the confirmation page can offer its PDF and an emailed copy. */
  receipt?: string | null;
  /** Keys of the questions whose answer was wrong, so the page marks them. Question keys only, never answers. */
  bad?: readonly string[];
  /** The key of the page break that starts the page to open; left out for the first page. */
  page?: string | null;
  /** The address comes from Continue or Back, not from a saved link: no "welcome back" notice. */
  stepped?: boolean;
  /** Open the review step. */
  review?: boolean;
}

// The public page for a form, with the query the page reads. Only codes, tokens and question keys go into the URL.
export function formPagePath(publicId: string, options: FormPagePathOptions = {}): string {
  const search = new URLSearchParams();
  if (options.draft) search.set("draft", options.draft);
  if (options.link) search.set("link", options.link);
  if (options.msg) search.set("msg", options.msg);
  if (options.done) search.set("done", "1");
  if (options.receipt) search.set("r", options.receipt);
  if (options.bad && options.bad.length > 0) search.set("bad", options.bad.join(","));
  if (options.page) search.set("page", options.page);
  if (options.review) search.set("review", "1");
  if (options.stepped) search.set("step", "1");
  const query = search.toString();
  return "/f/" + encodeURIComponent(publicId) + (query ? "?" + query : "");
}
