"use server";

import { z } from "zod";
import type { SearchExtraItem } from "@/components/shell/types";
import { requireCtx } from "@/lib/auth/require-ctx";
import { searchPalette } from "@/server/shell/search-palette";

const querySchema = z.string().trim().max(100);

// The search palette's clients and people for the typed text. A bad or empty query, or a signed-out caller, gets nothing.
export async function searchPaletteAction(query: string): Promise<SearchExtraItem[]> {
  const parsed = querySchema.safeParse(query);
  if (!parsed.success || parsed.data === "") return [];
  try {
    return await searchPalette(await requireCtx(), parsed.data);
  } catch {
    return [];
  }
}
