import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";

export type VaultAiState = "ready" | "needsDefault" | "none";

// Whether the vault can read documents with AI: "ready" when an AI connector is in use (the default, else the only enabled one),
// "needsDefault" when several are enabled and none is the default, else "none". It only checks that a connector exists: the settings
// are never decrypted on a page load. Any failure reads as "none", so a page never fails because of this check.
export async function getVaultAiState(ctx: Ctx): Promise<VaultAiState> {
  try {
    await requirePermission(ctx, "vault", "read");
    const { connector, needsDefault } = await findConnectorInUse(ctx, "AI");
    return connector !== null ? "ready" : needsDefault ? "needsDefault" : "none";
  } catch {
    return "none";
  }
}
