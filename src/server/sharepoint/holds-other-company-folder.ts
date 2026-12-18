import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { folderAddress } from "@/lib/sharepoint/folder-address";

// True when another company's linked folder sits inside the folder given (in the same connector and library). A folder whose address only starts
// the same way ("0. ZZ Client Files 2" next to "0. ZZ Client Files") is not counted. Reads the database only; no SharePoint call.
export async function holdsOtherCompanyFolder(ctx: Ctx, input: { companyId: string; connectorId: string; driveId: string; folderWebUrl: string }): Promise<boolean> {
  const prefix = folderAddress(input.folderWebUrl);
  const others = await getScopedDb(ctx).companySharePointFolder.findMany({
    where: { connectorId: input.connectorId, driveId: input.driveId, companyId: { not: input.companyId } },
    select: { folderWebUrl: true },
  });
  return others.some((other) => folderAddress(other.folderWebUrl) !== prefix && folderAddress(other.folderWebUrl).startsWith(prefix));
}
