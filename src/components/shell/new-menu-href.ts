import { COMPANY_ID_PATTERN } from "@/lib/validation/company-id-pattern";

const WIZARD_HREF = "/documents/esigning/new";

// The New menu's "Prepare an e-sign envelope" link carries the page it was opened from, so Cancel and Back return there,
// and the company when that page is a company's (not the new-company or BizFile pages). Other links, and the wizard and
// list pages themselves, are unchanged.
export function newMenuHref(href: string, pathname: string | null, search: string): string {
  if (href !== WIZARD_HREF || pathname === null) return href;
  if (pathname.startsWith(WIZARD_HREF)) return href;
  if (pathname === "/documents/esigning" && search === "") return href;
  const segment = /^\/companies\/([^/]+)/.exec(pathname)?.[1];
  const company = segment && segment !== "new" && segment !== "bizfile" && COMPANY_ID_PATTERN.test(segment) ? segment : null;
  const from = pathname + (search ? "?" + search : "");
  return href + "?" + (company ? "company=" + encodeURIComponent(company) + "&" : "") + "back=" + encodeURIComponent(from);
}
