import type { Ctx } from "@/lib/ctx/types";
import { readUnsupportedTags } from "./read-unsupported-tags";

// The control tags of a Word template that Oakportal cannot fill yet or that need an agreement, as far as they can be told; a scan of its file is saved (readUnsupportedTags).
export async function ensureUnsupportedTags(ctx: Ctx, row: { id: string; contentJson: unknown; updatedAt?: Date }): Promise<string[]> {
  return (await readUnsupportedTags(ctx, row)).tags;
}
