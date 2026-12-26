import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { describeUnsupportedOakDocTags } from "@/lib/templates/oak-doc/describe-unsupported-oak-doc-tags";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { checkWordTemplateFile } from "./check-word-template-file";
import type { WordTemplateFileState } from "./read-word-template-file-state";
import { ensureUnsupportedTags } from "./ensure-unsupported-tags";

export type WordTemplateState = {
  // "ready": the Word file is in storage and matches its record. "missing": not in storage. "mismatch": there, but not the recorded file. "unread": the disk did not give it just now.
  fileState: WordTemplateFileState["state"];
  // True when fileState is "ready".
  fileReady: boolean;
  // The fields only a person can answer ("custom.<key>" and the like): the questions the Generate wizard asks.
  customTags: string[];
  // What the template needs that Oakportal cannot fill yet ("other Word sections"...), from the tags kept with its file; empty when it is ready.
  needs: string[];
  // True for an engagement letter: it lists an agreement's services, fees or companies, so it can only be made for an agreement.
  needsAgreement: boolean;
};

// The Oakcloud Word templates among the given ones (or all live ones), by id. The database filters on the one key, so the editor JSON
// of ordinary templates is never loaded.
export async function findWordTemplateStates(ctx: Ctx, ids?: readonly string[]): Promise<Map<string, WordTemplateState>> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: {
      deletedAt: null,
      ...(ids ? { id: { in: [...ids] } } : {}),
      contentJson: { path: ["oakDoc"], not: Prisma.AnyNull },
    },
    select: { id: true, contentJson: true, category: true, updatedAt: true },
  });
  const states = await Promise.all(
    rows.map(async (row): Promise<[string, WordTemplateState]> => {
      const metadata = readOakDocMetadata(row.contentJson);
      const unsupported = await ensureUnsupportedTags(ctx, row);
      const fileState = metadata ? await checkWordTemplateFile(row.contentJson, metadata.storageKey + ":" + metadata.sha256) : "missing";
      return [
        row.id,
        {
          fileState,
          fileReady: fileState === "ready",
          customTags: readOakDocAskedTags(row.contentJson, row.category),
          needs: describeUnsupportedOakDocTags(unsupported),
          needsAgreement: unsupported.some(isAgreementTag),
        },
      ];
    }),
  );
  return new Map(states);
}
