import type { Ctx } from "@/lib/ctx/types";
import type { WriteResult } from "@/lib/proposals/write-result";
import { moveToBin } from "./clear/move-to-bin";

// Moves one section to the recycle bin (see moveToBin: refused while a service has it as its scope, or a template or another section prints it). Its reference name stays taken.
export async function archivePartial(ctx: Ctx, id: string): Promise<WriteResult<{ id: string }>> {
  await moveToBin(ctx, { sectionIds: [id] });
  return { kind: "done", value: { id } };
}
