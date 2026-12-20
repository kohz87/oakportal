import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The UENs (upper case) of every company in the workspace, deleted ones included, so their ACRA rows survive the import.
export async function loadAcraWorkspaceUens(ctx: Ctx): Promise<Set<string>> {
  const companies = await getScopedDb(ctx).company.findMany({ select: { uen: true } });
  return new Set(companies.map((company) => company.uen.trim().toUpperCase()));
}
