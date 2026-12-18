import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { clientsFolderLabel } from "@/lib/sharepoint/clients-folder-label";
import { companyFolderSearchTerm } from "@/lib/sharepoint/company-folder-search-term";
import { listChildItems } from "@/lib/sharepoint/list-child-items";
import { squashName as squash } from "@/lib/sharepoint/squash-name";
import { safeItemName } from "@/lib/sharepoint/safe-item-name";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findClientsFolder } from "./clients-folder";
import type { FolderCandidates } from "./company-folder-types";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";
import { companyFolderRefSchema } from "./schemas";

const MAX_CHOICES = 20;

// Folders in the clients folder whose name holds the company's name (without Pte. Ltd. and the like), best match first: the folder named exactly like the
// company, then the others. A person picks the right one, or makes a new folder.
export async function findCompanyFolderCandidates(ctx: Ctx, input: unknown): Promise<FolderCandidates> {
  const { companyId } = parseOrThrow(companyFolderRefSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const searchTerm = companyFolderSearchTerm(company.name);
  const newFolderName = safeItemName(company.name, "Company");
  const access = await openSharePointOrRefuse(ctx);
  const clients = await refuseOnSharePointFailure(() => findClientsFolder(access));
  const linked = await getScopedDb(ctx).companySharePointFolder.findFirst({
    where: { companyId, connectorId: access.connectorId, driveId: access.driveId },
    select: { folderItemId: true },
  });
  const about = { searchTerm, newFolderName, clientsName: clientsFolderLabel(access.clientsFolder.join("/")), linkedFolderId: linked?.folderItemId ?? null };
  if (!clients) return { ...about, hasClientsFolder: false, suggestedExists: false, choices: [] };
  const needle = squash(searchTerm);
  const exact = squash(company.name);
  const { items } = await refuseOnSharePointFailure(() => listChildItems(access, clients.id));
  const folders = items.filter((item) => item.folder && needle !== "" && squash(item.name).includes(needle));
  const rank = (name: string) => (squash(name) === exact ? 0 : squash(name) === needle ? 1 : 2);
  folders.sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  const suggestedExists = items.some((item) => item.folder && item.name.toLowerCase() === newFolderName.toLowerCase());
  return { ...about, hasClientsFolder: true, suggestedExists, choices: folders.slice(0, MAX_CHOICES).map(({ id, name, webUrl }) => ({ id, name, webUrl })) };
}
