import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The version number for the next set of issued PDFs: one above the highest that exists, so a retry never reuses a
// version that a failed run already wrote.
export async function nextArtifactVersion(ctx: Ctx, envelopeId: string): Promise<number> {
  const top = await getScopedDb(ctx).esigningIssuedArtifact.findFirst({
    where: { envelopeId },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  return (top?.version ?? 0) + 1;
}
