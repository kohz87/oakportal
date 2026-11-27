import type { Ctx } from "@/lib/ctx/types";
import { liveCompanyId } from "./live-company-id";
import { readShellCookies } from "./read-shell-cookies";

// The company picked in the top bar (op_company cookie), or undefined for all companies. A stale id (company deleted, or
// not in this workspace) or a person who cannot read companies counts as all companies, so a list never goes empty silently.
export async function readCompanyScope(ctx: Ctx): Promise<string | undefined> {
  const { companyId } = await readShellCookies();
  return companyId ? liveCompanyId(ctx, companyId) : undefined;
}
