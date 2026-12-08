import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { ROOT_FOLDER_NAME } from "@/lib/graph/graph-constants";
import { ensureFolderPath } from "@/lib/sharepoint/ensure-folder-path";
import { safeItemName } from "@/lib/sharepoint/safe-item-name";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";
import { companyFolderRefSchema } from "./schemas";
import { writeCompanyFolder } from "./write-company-folder";

// Makes Clients › <company name> (Clients too when it is missing; a folder of that name that is already there is used, nothing is renamed or
// emptied) and links the company to it.
export async function createCompanyFolder(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId } = parseOrThrow(companyFolderRefSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const access = await openSharePointOrRefuse(ctx);
  const folder = await refuseOnSharePointFailure(() => ensureFolderPath(access, "root", [ROOT_FOLDER_NAME, safeItemName(company.name, "Company")]));
  await writeCompanyFolder(ctx, { companyId, companyName: company.name, connectorId: access.connectorId, driveId: access.driveId, folder, how: "created" });
}
