import type { Ctx } from "@/lib/ctx/types";
import { loadCompanyChoices } from "../../_shared/load-company-choices";

// Companies to start the "Link company" picker with (typing finds the rest). Null when the person may not read
// companies, so the link form is hidden.
export async function loadCompanyOptions(ctx: Ctx): Promise<{ value: string; label: string }[] | null> {
  return loadCompanyChoices(ctx);
}
