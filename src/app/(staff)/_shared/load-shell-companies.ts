import type { CompanyOption } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { listRecentCompanies } from "@/server/companies/list-recent-companies";

// The sidebar picker's companies and the one currently picked. Without permission or on any failure the list is empty
// and the picker shows all companies, so the shell never fails because of it.
export async function loadShellCompanies(
  ctx: Ctx,
  selectedId: string | null,
): Promise<{ companies: CompanyOption[]; currentId: string | null }> {
  try {
    return await listRecentCompanies(ctx, selectedId);
  } catch {
    return { companies: [], currentId: null };
  }
}
