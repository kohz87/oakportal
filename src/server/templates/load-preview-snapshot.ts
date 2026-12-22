import type { Ctx } from "@/lib/ctx/types";
import { loadCompanySnapshot, type PreviewSnapshot } from "./load-company-snapshot";
import { sampleCompanyId } from "./sample-company-id";

export type { PreviewSnapshot };

// Sample data for previews and PDFs: the sample company, loaded like any other company.
export async function loadPreviewSnapshot(ctx: Ctx): Promise<PreviewSnapshot> {
  return loadCompanySnapshot(ctx, await sampleCompanyId(ctx));
}
