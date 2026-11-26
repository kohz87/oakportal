import { z } from "zod";

const DownloadQuery = z.object({
  a: z.string().min(1).max(100),
  x: z.string().regex(/^\d{1,12}$/),
  s: z.string().min(1).max(100),
});

// The a, x and s parameters of a completion link, or null when any is missing or malformed.
export function parseDownloadQuery(params: URLSearchParams): { artifactId: string; expiresAt: string; signature: string } | null {
  const parsed = DownloadQuery.safeParse({ a: params.get("a"), x: params.get("x"), s: params.get("s") });
  if (!parsed.success) return null;
  return { artifactId: parsed.data.a, expiresAt: parsed.data.x, signature: parsed.data.s };
}
