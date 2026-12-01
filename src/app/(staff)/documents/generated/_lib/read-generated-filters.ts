import { listGeneratedDocumentsSchema } from "@/server/generation/schemas";

export interface GeneratedFilters {
  status: "all" | "DRAFT" | "FINALIZED" | "ARCHIVED";
  q: string;
  /** Only the documents of one generation batch (?batch=), for the wizard's "Open generated documents". */
  batchId?: string;
}

// Reads ?status=, ?q= and ?batch= from the URL. Unknown values fall back to showing everything.
export function readGeneratedFilters(params: Record<string, string | string[] | undefined>): GeneratedFilters {
  const first = (key: string): string => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const parsed = listGeneratedDocumentsSchema.safeParse({ status: first("status") || "all", q: first("q").trim().slice(0, 120), batchId: first("batch") || undefined });
  if (!parsed.success) return { status: "all", q: "" };
  return { status: parsed.data.status, q: parsed.data.q, ...(parsed.data.batchId ? { batchId: parsed.data.batchId } : {}) };
}
