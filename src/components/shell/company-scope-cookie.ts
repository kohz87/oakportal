import { ALL_COMPANIES, COMPANY_COOKIE } from "./shell-keys";

const ONE_YEAR_SECONDS = 31536000;

/** The cookie text for the top-bar company choice. All companies (or no id) removes the cookie so every list shows everything. */
export function companyScopeCookie(companyId: string): string {
  const base = "; path=/; samesite=lax";
  if (!companyId || companyId === ALL_COMPANIES) return COMPANY_COOKIE + "=; max-age=0" + base;
  return COMPANY_COOKIE + "=" + encodeURIComponent(companyId) + "; max-age=" + ONE_YEAR_SECONDS + base;
}
