import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ACRA_SYNC_LOCK_STALE_MS } from "./acra-sync-config";
import { readAcraRefusedDrops } from "./read-acra-refused-drops";
import type { StartAcraSyncResult } from "./start-acra-sync";

// "Accept the smaller register": after a run was refused because the download was far smaller than the copy on file, a person with
// acra:update says the smaller register is right. The next run (only that one) then keeps it, but is still checked against the counts of the
// refused run, so a further drop is refused; a download with no usable rows is refused too. Allowed only while the state shows a refused run
// and no sync is running. seen is the refusal's drops as the page showed them (readAcraRefusedDrops, as JSON): a click on a page that is out
// of date, after a newer run was refused, changes nothing. Accepting again before the sync starts is harmless. The audit entry holds every drop.
// Does not start the run; the action starts it after this.
export async function acceptSmallerAcraRegister(ctx: Ctx, seen: string): Promise<StartAcraSyncResult> {
  await requirePermission(ctx, "acra", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const state = await tx.acraSyncState.findFirst({ where: { id: "main" }, select: { refusedDrops: true } });
    const drops = readAcraRefusedDrops(state?.refusedDrops);
    if (drops.length === 0) return { ok: false, error: "There is no refused sync to accept." };
    if (JSON.stringify(drops) !== seen) return { ok: false, error: "The refused sync has changed. Reload the page to see the counts before accepting." };
    const accepted = await tx.acraSyncState.updateMany({
      where: { id: "main", OR: [{ lockHeartbeatAt: null }, { lockHeartbeatAt: { lt: new Date(Date.now() - ACRA_SYNC_LOCK_STALE_MS) } }] },
      data: { smallerAccepted: true },
    });
    if (accepted.count !== 1) return { ok: false, error: "An ACRA sync is already running." };
    const what = drops.map((drop) => (drop.dataset ? "dataset " + drop.dataset : "the register") + ": " + drop.previous + " records on file, " + drop.kept + " in the download");
    await writeAudit(tx, ctx, {
      action: "ACRA_SMALLER_REGISTER_ACCEPTED",
      resource: "acra",
      summary: "Accepted a smaller ACRA register (" + what.join("; ") + ")",
      before: { drops: drops.map((drop) => ({ dataset: drop.dataset, recordsOnFile: drop.previous })) },
      after: { drops: drops.map((drop) => ({ dataset: drop.dataset, recordsInDownload: drop.kept })) },
    });
    return { ok: true, message: "The smaller register is accepted for the next sync." };
  });
}
