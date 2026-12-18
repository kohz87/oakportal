import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { folderAddress } from "@/lib/sharepoint/folder-address";

// True when the folder given is, or sits inside, another company's linked folder (in the same connector and library): what is in there belongs to
// that company. Reads the database only; no SharePoint call.
export async function isInOtherCompanyFolder(ctx: Ctx, input: { companyId: string; connectorId: string; driveId: string; folderWebUrl: string }): Promise<boolean> {
  const address = folderAddress(input.folderWebUrl);
  const others = await getScopedDb(ctx).companySharePointFolder.findMany({
    where: { connectorId: input.connectorId, driveId: input.driveId, companyId: { not: input.companyId } },
    select: { folderWebUrl: true },
  });
  return others.some((other) => address.startsWith(folderAddress(other.folderWebUrl)));
}
