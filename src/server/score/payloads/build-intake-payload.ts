import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { appLink } from "../app-link";

// One intake item: where it came from, what it is for, and the changes it proposes.
export async function buildIntakePayload(ctx: Ctx, proposalId: string): Promise<TriggerPayload> {
  const item = await getIntakeItem(ctx, { proposalId });
  if (!item) throw new NotFoundError("Intake item not found.");
  return {
    ref: item.companyName ?? item.title,
    title: item.title,
    link: appLink("/documents/intake"),
    details: [
      "From: " + item.sourceName,
      "Status: " + item.status,
      ...item.summary.map((line) => line.label + ": " + line.value),
    ],
  };
}
