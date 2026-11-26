// The link a company chip uses: it clears the top-bar company choice (op_company) and then goes to the given page.
// A plain link to a route handler, so it works without JavaScript.
export function clearCompanyScopeHref(next: string): string {
  return "/company-scope/clear?next=" + encodeURIComponent(next);
}
