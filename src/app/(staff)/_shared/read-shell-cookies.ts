import { cookies } from "next/headers";
import { COMPANY_COOKIE } from "@/components/shell/shell-keys";

// The shell choice kept in a cookie: the picked company id (null for all companies or a malformed value).
export async function readShellCookies(): Promise<{ companyId: string | null }> {
  const jar = await cookies();
  const company = jar.get(COMPANY_COOKIE)?.value ?? "";
  const valid = /^[a-z0-9]{1,64}$/i.test(company) && company !== "all";
  return { companyId: valid ? company : null };
}
