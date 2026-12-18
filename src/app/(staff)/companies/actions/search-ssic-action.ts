"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { searchSsicCodes } from "@/server/ssic/search-ssic-codes";

// The codes that match a query for the SSIC picker. A person without company access gets no matches rather than an error.
export async function searchSsicAction(query: string): Promise<{ code: string; description: string }[]> {
  try {
    const ctx = await requireCtx();
    return await searchSsicCodes(ctx, { q: query, limit: 20 });
  } catch (err) {
    if (err instanceof PermissionError) return [];
    throw err;
  }
}
