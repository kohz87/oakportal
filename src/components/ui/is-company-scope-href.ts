// True for a link that goes through the route clearing the top-bar company choice. Such a link has to be a plain <a>: a Next link would prefetch the route, which clears the company just by showing the page.
export function isCompanyScopeHref(href: string): boolean {
  return href.startsWith("/company-scope/");
}
