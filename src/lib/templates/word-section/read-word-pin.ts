import { z } from "zod";

const pinSchema = z.object({ partialId: z.string().max(64).optional().catch(undefined), version: z.number().int(), sha256: z.string().regex(/^[a-f0-9]{64}$/), storageKey: z.string().min(1).max(1000), nested: z.unknown().optional() });
export type WordPin = z.infer<typeof pinSchema>;

// partialId: the section whose file it is. nested: the Word sections inside it, as pins of their own.
// The Word file an agreement's copy of a scope of work names, as Oakcloud wrote it, or null when it names none that can be read.
export function readWordPin(html: string): WordPin | null {
  const payload = /data-oakdoc-sow="([^"]*)"/.exec(html)?.[1];
  if (payload === undefined) return null;
  try {
    return pinSchema.safeParse((JSON.parse(decodeURIComponent(payload)) as { pin?: unknown } | null)?.pin).data ?? null;
  } catch {
    return null;
  }
}
