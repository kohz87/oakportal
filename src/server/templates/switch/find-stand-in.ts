import type { Ctx } from "@/lib/ctx/types";
import { listConversions } from "../convert-word/list-conversions";
import { readSwitchRecord } from "./read-switch-record";

// The Oakportal version that is on in the place of a Word template that is off, or null.
export async function findStandIn(ctx: Ctx, wordTemplateId: string): Promise<{ id: string; name: string } | null> {
  for (const { id, name, isActive } of await listConversions(ctx, wordTemplateId)) {
    if (isActive && (await readSwitchRecord(ctx, id))) return { id, name };
  }
  return null;
}
