"use server";

import { z } from "zod";
import type { SearchExtraItem } from "@/components/shell/types";
import { requireCtx } from "@/lib/auth/require-ctx";
import { searchPalette } from "@/server/shell/search-palette";

// Two characters at least: each keystroke runs several queries, and one letter would match nearly everything.
const querySchema = z.string().trim().max(100);
const MIN_QUERY_LENGTH = 2;

// The search palette's clients, people, documents and forms for the typed text (only companies when asked). A bad or too short query, or a signed-out caller, gets nothing.
export async function searchPaletteAction(query: string, only?: "companies"): Promise<SearchExtraItem[]> {
  const parsed = querySchema.safeParse(query);
  if (!parsed.success || parsed.data.length < MIN_QUERY_LENGTH) return [];
  try {
    return await searchPalette(await requireCtx(), parsed.data, only === "companies" ? "companies" : undefined);
  } catch {
    return [];
  }
}
