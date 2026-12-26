import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { requirePersonWriter } from "../require-person-writer";
import { convertWordSection } from "./convert-word-section";
import { listWordSections } from "./list-word-sections";

// problem: why it is still a Word file, or null when it was converted; changes: what of it prints otherwise than in Word.
export type ConvertedSection = { id: string; name: string; problem: string | null; changes: string[] };

// Converts every live section that is still a Word file, each by itself: one that cannot be brought over stays as it is and stops no other.
export async function convertAllWordSections(ctx: Ctx): Promise<ConvertedSection[]> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  const done: ConvertedSection[] = [];
  for (const { id, name, version } of await listWordSections(ctx)) {
    try {
      const { changes } = await convertWordSection(ctx, { sectionId: id, seenVersion: version });
      done.push({ id, name, problem: null, changes });
    } catch (err) {
      // Somebody else converted it since the list was read: it is what was asked for.
      const now = await getScopedDb(ctx).templatePartial.findFirst({ where: { id, deletedAt: null }, select: { contentJson: true } });
      if (now && !isOakDocTemplate(now.contentJson)) {
        done.push({ id, name, problem: null, changes: [] });
        continue;
      }
      const problem = err instanceof AppError ? err.message : "Something went wrong. (Reference " + logUnexpectedError("A Word section was not converted", err) + ")";
      done.push({ id, name, problem, changes: [] });
    }
  }
  return done;
}
