import { notFound, redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getCompany } from "@/server/companies/get-company";
import type { CompanyView } from "./company-view";

export type LoadedCompany = { ok: true; ctx: Ctx; view: CompanyView } | { ok: false; message: string };

// Loads the signed-in person's context and the company. An unknown id is a 404; no session goes to sign-in.
export async function loadCompany(companyId: string): Promise<LoadedCompany> {
  let ctx: Ctx;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  try {
    const view = await getCompany(ctx, { companyId });
    return { ok: true, ctx, view };
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof PermissionError) return { ok: false, message: err.message };
    throw err;
  }
}
