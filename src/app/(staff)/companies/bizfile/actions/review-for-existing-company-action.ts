"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { proposeBizfileForExistingCompany } from "@/server/intake/extraction/propose-bizfile-for-existing-company";

// Offers a BizFile that was read for a new company to the existing company with the same UEN, then opens the intake item.
export async function reviewBizfileForExistingCompanyAction(documentId: string): Promise<{ ok: false; error: string }> {
  let proposalId = "";
  try {
    const ctx = await requireCtx();
    const result = await proposeBizfileForExistingCompany(ctx, { documentId });
    proposalId = result.proposalId;
  } catch (err) {
    if (err instanceof AppError) return { ok: false, error: err.message };
    return { ok: false, error: "Something went wrong. Try again." };
  }
  revalidatePath("/documents/intake");
  redirect("/documents/intake?item=" + proposalId);
}
