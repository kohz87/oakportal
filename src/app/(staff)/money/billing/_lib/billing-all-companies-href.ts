import { firstParam } from "@/lib/url/first-param";
import { clearCompanyScopeHref } from "../../../_shared/clear-company-scope-href";

// The page filter's "All companies" arrives as an empty ?companyId=. With a top-bar company set, that choice must clear it
// (the same route as the scope chip), or the page would fall back to that company. Null when there is nothing to clear.
export function billingAllCompaniesHref(params: Record<string, string | string[] | undefined>, scopeId: string | undefined): string | null {
  if (!scopeId || params.companyId === undefined) return null;
  if ((firstParam(params.companyId) ?? "").trim() !== "") return null;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "companyId" || key === "page") continue;
    const first = firstParam(value);
    if (first) query.append(key, first);
  }
  const text = query.toString();
  return clearCompanyScopeHref("/money/billing" + (text ? "?" + text : ""));
}
