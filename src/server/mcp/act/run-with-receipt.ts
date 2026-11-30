import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError } from "@/lib/errors";
import { errorMessageForAgent } from "../error-message-for-agent";
import { sanitizeOutput } from "../output/sanitize-output";

type Stored = { ok: true; value: unknown } | { ok: false; message: string };

// Runs an act call at most once per (token, tool, key), and only for the same arguments. The receipt row is claimed before the call, so two parallel
// calls cannot both run. The outcome, success or failure, is stored and replayed: a call that failed after mailing is
// never repeated, and the agent must pick a new key to try again.
export async function runWithReceipt(
  ctx: Ctx,
  receipt: { tokenId: string; tool: string; key: string },
  digest: string,
  run: () => Promise<unknown>,
): Promise<unknown> {
  const scoped = getScopedDb(ctx);
  try {
    await scoped.agentActionReceipt.create({ data: { ...receipt, argsDigest: digest, workspaceId: ctx.workspaceId } });
  } catch (err) {
    if ((err as { code?: string } | null)?.code !== "P2002") throw err;
    const row = await scoped.agentActionReceipt.findFirst({ where: receipt, select: { result: true, completedAt: true, argsDigest: true } });
    // Checked before anything is replayed: the key belongs to the call that claimed it, not to whatever arrives with it next.
    if (row && row.argsDigest !== digest) throw new ConflictError("This idempotency key was used for a different call. Use a new key.");
    if (!row || !row.completedAt) throw new ConflictError("A call with this idempotency key is still running.");
    const stored = row.result as Stored;
    if (stored.ok) return stored.value;
    throw new ConflictError("This idempotency key was already used and that call failed: " + stored.message + " Use a new key to try again.");
  }
  const finish = (result: Stored) =>
    scoped.agentActionReceipt.updateMany({ where: receipt, data: { result: toInputJson(result), completedAt: new Date() } });
  try {
    const value = await run();
    await finish({ ok: true, value: sanitizeOutput(value) });
    return value;
  } catch (err) {
    await finish({ ok: false, message: errorMessageForAgent(err) });
    throw err;
  }
}
