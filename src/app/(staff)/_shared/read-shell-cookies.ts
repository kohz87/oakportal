import { cookies } from "next/headers";
import { COMPANY_COOKIE } from "@/components/shell/shell-keys";
import { parseCompanyCookie } from "./parse-company-cookie";

// The shell choice kept in a cookie: the picked company id (null for all companies or a malformed value).
export async function readShellCookies(): Promise<{ companyId: string | null }> {
  const jar = await cookies();
  return { companyId: parseCompanyCookie(jar.get(COMPANY_COOKIE)?.value) };
}
