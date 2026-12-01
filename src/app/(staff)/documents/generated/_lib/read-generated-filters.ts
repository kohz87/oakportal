import { listGeneratedDocumentsSchema } from "@/server/generation/schemas";

export interface GeneratedFilters {
  status: "all" | "DRAFT" | "FINALIZED" | "ARCHIVED";
  q: string;
}

// Reads ?status= and ?q= from the URL. Unknown values fall back to showing everything.
export function readGeneratedFilters(params: Record<string, string | string[] | undefined>): GeneratedFilters {
  const first = (key: string): string => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const parsed = listGeneratedDocumentsSchema.safeParse({ status: first("status") || "all", q: first("q").trim().slice(0, 120) });
  if (!parsed.success) return { status: "all", q: "" };
  return parsed.data;
}

