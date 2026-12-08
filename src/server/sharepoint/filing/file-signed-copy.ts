import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { FILING_LEASE_MS } from "@/lib/sharepoint/sharepoint-constants";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { fileNameLimit } from "@/lib/sharepoint/file-name-limit";
import { quickXorHash } from "@/lib/sharepoint/quick-xor-hash";
import { uploadNewFile } from "@/lib/sharepoint/upload-new-file";
import type { OpenSharePoint } from "../open-sharepoint";
import { FilingNeedsReview } from "./filing-needs-review";
import { readFilingSource } from "./read-filing-source";
import { resolveFilingDestination } from "./resolve-filing-destination";
import { filingFileName } from "./filing-file-name";

// Uploads one claimed filing (a signed copy, or a finalised generated document). Safe to run again: the destination and the file name are saved on the row before the upload, so a retry after a lost
// answer finds its own file under that name and takes it as done instead of filing a second copy. Nothing is ever replaced. Every write to the row
// carries the claimToken: a worker whose lease was taken over cannot overwrite the new worker's result. A file already under a name is the filing's own
// only when its content is the same (QuickXorHash and size; and, when Graph says who made it, made by this app) AND either this filing saved that name on
// an earlier try or its own upload just ran into it, so another workspace's or another filing's file is never taken for it, not even an identical one.
export async function fileSignedCopy(ctx: Ctx, access: OpenSharePoint, row: EsigningSharePointFiling): Promise<DriveItem> {
  const scoped = getScopedDb(ctx);
  const own = { id: row.id, claimToken: row.claimToken };
  const bytes = await readFilingSource(ctx, row);
  const destination = await resolveFilingDestination(access, row);
  // A name saved for another folder (the company's folder was deleted between two tries) means nothing in this one: it is cleared, not kept.
  const folderChanged = row.resolvedDestinationId !== null && row.resolvedDestinationId !== destination.folderId;
  const saved = await scoped.esigningSharePointFiling.updateMany({
    where: own,
    data: {
      resolvedDestinationDriveId: access.driveId,
      resolvedDestinationId: destination.folderId,
      ...(folderChanged ? { targetFileName: null } : {}),
      ...(destination.rerouted ? { destinationKind: "ORPHAN", routingReason: "COMPANY_FOLDER_UNAVAILABLE" } : {}),
    },
  });
  if (saved.count !== 1) throw new FilingNeedsReview("Another worker took this filing over.");
  const reserveName = async (name: string): Promise<boolean> => {
    try {
      const reserved = await scoped.esigningSharePointFiling.updateMany({ where: own, data: { targetFileName: name } });
      return reserved.count === 1;
    } catch (err) {
      // The unique index on the folder and name: another filing holds this name, so the next suffix is tried.
      if ((err as { code?: string }).code === "P2002") return false;
      throw err;
    }
  };
  const hash = quickXorHash(bytes);
  const earlierName = folderChanged ? null : row.targetFileName;
  const { item } = await uploadNewFile(access, {
    parentId: destination.folderId,
    fileName: filingFileName(row, fileNameLimit(destination.folderPathLength)),
    bytes,
    earlierName,
    reserveName,
    // The lease is renewed before every fragment, so a big file on a slow line does not run past it; a lost claim stops the upload.
    onProgress: async () => {
      const renewed = await scoped.esigningSharePointFiling.updateMany({ where: own, data: { leaseExpiresAt: new Date(Date.now() + FILING_LEASE_MS) } });
      if (renewed.count !== 1) throw new FilingNeedsReview("Another worker took this filing over.");
    },
    isOwnEarlierUpload: (item, name, afterOwnUpload) => {
      const maker = item.createdBy?.application?.id;
      const sameContent = item.size === bytes.byteLength && item.file?.hashes?.quickXorHash === hash && (maker === undefined || maker === access.clientId);
      return sameContent && (afterOwnUpload || name === earlierName);
    },
  });
  return item;
}
