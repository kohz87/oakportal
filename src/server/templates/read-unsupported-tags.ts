import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { unsupportedLabel } from "@/lib/templates/oak-doc/unsupported-label";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { readWordTemplateFileState } from "./read-word-template-file-state";
import { scanFailures, SCAN_FAILURE_MS } from "./scan-failures";

// The control tags of a Word template that Oakportal cannot fill yet (partials) or that need an agreement (an engagement letter's slots). They are kept in the template's Word-file record when the file is
// imported or replaced; a template imported before that is read from its file once and the answer saved, but only if the record still
// holds the same file (checksum) that was read, so a file replaced meanwhile is never overwritten, and the "updated" time is left as it
// was. A file that cannot be read is not tried again for five minutes; one the disk did not give is, at once. Without a readable file, the field list is the best that can be said, and sure is false: there may be others. keep: false
// saves nothing, for a caller that promises to change nothing.
export async function readUnsupportedTags(ctx: Ctx, row: { id: string; contentJson: unknown; updatedAt?: Date }, keep = true): Promise<{ tags: string[]; sure: boolean }> {
  const metadata = readOakDocMetadata(row.contentJson);
  if (!metadata) return { tags: [], sure: false };
  if (metadata.unsupportedTags !== null) return { tags: metadata.unsupportedTags, sure: true };
  const fallback = { tags: metadata.fieldTags.filter((tag) => unsupportedLabel(tag) !== null || isAgreementTag(tag)), sure: false };
  const key = metadata.storageKey + ":" + metadata.sha256;
  const failedAt = scanFailures.get(key);
  if (failedAt !== undefined && Date.now() - failedAt < SCAN_FAILURE_MS) return fallback;
  const file = await readWordTemplateFileState(row.contentJson);
  if (file.state === "unread") return fallback;
  const scan = file.state === "ready" ? await scanOakDocFile(file.bytes).catch(() => null) : null;
  if (!scan) {
    scanFailures.set(key, Date.now());
    return fallback;
  }
  const found = { tags: scan.unsupportedTags, sure: true };
  if (!keep) return found;
  const json = row.contentJson as { oakDoc: Record<string, unknown> };
  await getScopedDb(ctx)
    .documentTemplate.updateMany({
      where: { id: row.id, contentJson: { path: ["oakDoc", "sha256"], equals: json.oakDoc.sha256 as string } },
      data: {
        contentJson: { ...json, oakDoc: { ...json.oakDoc, unsupportedTags: scan.unsupportedTags } } as Prisma.InputJsonValue,
        ...(row.updatedAt ? { updatedAt: row.updatedAt } : {}),
      },
    })
    .catch(() => undefined);
  return found;
}
