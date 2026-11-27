import type { Prisma } from "@/generated/prisma/client";
import { purgeQuote } from "../../../../../scripts/migration/repair/lib/purge-quote";
import { CREDENTIAL_COLUMNS } from "./credential-columns";
import type { LiveCredentials } from "./credential-types";

// Reads, before anything is deleted, the live link, token and secret state of this workspace (hashes and state columns, never
// the clear tokens), so the restore can keep revoked, cancelled, expired and rotated credentials as they are now.
export async function captureLiveCredentials(tx: Prisma.TransactionClient, workspaceId: string): Promise<LiveCredentials> {
  const live: LiveCredentials = new Map();
  for (const [model, columns] of Object.entries(CREDENTIAL_COLUMNS)) {
    const names = ["id", ...columns].map(purgeQuote).join(", ");
    const rows = await tx.$queryRawUnsafe<Record<string, unknown>[]>("SELECT " + names + " FROM " + purgeQuote(model) + ' WHERE "workspaceId" = $1', workspaceId);
    live.set(model, new Map(rows.map((row) => [String(row.id), row])));
  }
  return live;
}
