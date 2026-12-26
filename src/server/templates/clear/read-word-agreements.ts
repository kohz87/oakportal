import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { readUnsupportedTags } from "../read-unsupported-tags";

export type WordAgreements = { /** The Word templates that hold a service agreement. */ held: Set<string>; /** The ones it cannot be told of: their file is missing or cannot be read. */ unread: Set<string> };

// Which Word templates hold a service agreement. Their files may have to be read, so this is asked before the locks are taken, never under them. Saves nothing: a dry run changes no row.
export async function readWordAgreements(ctx: Ctx): Promise<WordAgreements> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({ where: { deletedAt: null, contentJson: { path: ["oakDoc"], not: Prisma.AnyNull } }, select: { id: true, contentJson: true } });
  const read = await Promise.all(rows.map(async (row) => ({ id: row.id, ...(await readUnsupportedTags(ctx, row, false)) })));
  const held = read.filter((one) => one.tags.some(isAgreementTag));
  return { held: new Set(held.map((one) => one.id)), unread: new Set(read.filter((one) => !one.sure && !held.includes(one)).map((one) => one.id)) };
}
