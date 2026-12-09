import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { DriveAccess } from "@/lib/sharepoint/drive-access";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { ensureFolderPath } from "@/lib/sharepoint/ensure-folder-path";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { libraryPathLength } from "@/lib/sharepoint/library-path-length";
import { AD_HOC_FOLDER_NAME } from "@/lib/sharepoint/sharepoint-constants";
import { FilingNeedsReview } from "./filing-needs-review";
import { filingFolderSegments } from "./filing-folder-segments";

export interface FilingDestination {
  folderId: string;
  /** How long the folder's path is in the library, or null when SharePoint did not say (it limits how long the file name may be). */
  folderPathLength: number | null;
  /** Set when the company's folder was gone and the copy goes to Ad hoc signing instead. */
  rerouted: boolean;
}

// The folder a copy goes into, made as far as it is missing. The year is the last part of the path kept when the filing was queued. A signed copy's company
// folder that has been deleted in SharePoint, or is in another library than the one now set up, does not lose the copy: it goes to Ad hoc signing, and the filing says why
// (COMPANY_FOLDER_UNAVAILABLE). A generated document goes to a person instead.
// The library now set up must be the one the filing was queued for (a library set at queue time is kept in orphanDriveId, the company's in
// intendedCompanyDriveId), so a changed setting never sends a copy to a library nobody chose for it.
export async function resolveFilingDestination(access: DriveAccess, row: EsigningSharePointFiling): Promise<FilingDestination> {
  // A folder just made may come back without its path: it is read again, so the file-name limit is never silently dropped.
  const destinationOf = async (folder: DriveItem, rerouted: boolean): Promise<FilingDestination> => ({
    folderId: folder.id,
    folderPathLength: libraryPathLength(folder) ?? libraryPathLength((await getDriveItem(access, folder.id)) ?? folder),
    rerouted,
  });
  const segments = filingFolderSegments(row);
  if (row.orphanDriveId !== "" && row.orphanDriveId !== access.driveId) throw new FilingNeedsReview("The library now set up is not the one this filing was queued for. Retry sends it to the library now set up.");
  if (row.destinationKind === "INTENDED" && row.intendedCompanyFolderId) {
    // A company folder in another library than the one now set up counts as gone: it is not looked up there.
    const company = row.intendedCompanyDriveId === access.driveId ? await getDriveItem(access, row.intendedCompanyFolderId) : null;
    if (company?.folder) return await destinationOf(await ensureFolderPath(access, company.id, segments), false);
    // A generated document is never filed under Ad hoc signing: a person decides when its company's folder is gone.
    if (row.generatedDocumentId) throw new FilingNeedsReview("The company's folder is no longer in SharePoint, or is in another library than the one now set up. Link the company to a folder again, then Retry.");
    return await destinationOf(await ensureFolderPath(access, "root", [AD_HOC_FOLDER_NAME, segments[segments.length - 1]]), true);
  }
  if (row.generatedDocumentId) throw new FilingNeedsReview("This filing has no company folder to go into.");
  return await destinationOf(await ensureFolderPath(access, "root", [AD_HOC_FOLDER_NAME, segments[segments.length - 1]]), false);
}
