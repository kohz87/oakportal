import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { STAGE_CLAIM_PREFIX, STAGE_CLAIM_TTL_MS, stageClaimMarker } from "./stage-claim-marker";

// Claims a stage for one click before anything with an outside effect happens (a mail, a link, a Score job, a new service):
// one conditional update sets linkedRecordId to a marker, and only the request whose update matched goes on. A second tab or
// person pressing the same button at the same moment matches nothing and is refused, so nothing is sent or created twice. The
// run replaces the marker with the real id (recordStageLink); if it fails the claim is released so the person can try again.
// A claim left by a crashed request expires after a few minutes. The stage must not be linked to a real record yet.
export async function withStageClaim<T>(ctx: Ctx, stageId: string, run: () => Promise<T>): Promise<T> {
  const scoped = getScopedDb(ctx);
  const marker = stageClaimMarker(stageId);
  const claimed = await scoped.taskStage.updateMany({
    where: {
      id: stageId,
      status: { notIn: ["COMPLETED", "SKIPPED"] },
      OR: [{ linkedRecordId: null }, { linkedRecordId: { startsWith: STAGE_CLAIM_PREFIX }, updatedAt: { lt: new Date(Date.now() - STAGE_CLAIM_TTL_MS) } }],
    },
    data: { linkedRecordId: marker },
  });
  if (claimed.count !== 1) throw new ConflictError("This stage is already being started. Wait a moment, then reload the page.");
  try {
    return await run();
  } catch (err) {
    await scoped.taskStage.updateMany({ where: { id: stageId, linkedRecordId: marker }, data: { linkedRecordId: null } });
    throw err;
  }
}
