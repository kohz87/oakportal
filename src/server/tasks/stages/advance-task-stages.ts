import { advanceWaitUntilStages } from "./advance-wait-until-stages";
import { syncLinkedStages } from "./sync-linked-stages";

// One pass of the stage job for a workspace: date waits that are due, then form and request stages that were answered.
export async function advanceTaskStages(workspaceId: string, now: Date): Promise<{ waited: number; answered: number }> {
  const waited = await advanceWaitUntilStages(workspaceId, now);
  const answered = await syncLinkedStages(workspaceId);
  return { waited, answered };
}
