import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { searchDriveItems } from "@/lib/sharepoint/search-drive-items";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findClientsFolder } from "./clients-folder";
import type { LibraryHit, LibrarySearch } from "./library-folder-types";
import { loadLibraryLabel } from "./load-library-label";
import { openSharePointOrRefuse } from "./open-sharepoint-or-refuse";
import { isInsideRoot } from "./picker/is-inside-root";
import { itemPathOf } from "./picker/item-path-of";
import { refuseOnSharePointFailure } from "./refuse-on-sharepoint-failure";

// The most folders a search keeps, sorted by name; the rest are reported as truncated. Most parent folders a search reads to place its hits.
const MAX_HITS = 200;
const MAX_PARENT_READS = 50;

const searchSchema = z.object({
  companyId: z.string().trim().min(1).max(100),
  query: z.string().trim().min(2, "Type at least two letters.").max(100, "Use 100 characters or fewer."),
});

// Finds folders by name inside the clients folder, at any depth, for a person to open or link. Every word typed must appear in the name. A hit is
// kept only when it can be proved to sit inside the clients folder: from its own path, or else from its parent folder, which is read when Graph did
// not give the hit a path. Anything unprovable is left out. Only folders are returned. Read only, so nothing is audited.
export async function searchLibraryFolders(ctx: Ctx, input: unknown): Promise<LibrarySearch> {
  const { companyId, query } = parseOrThrow(searchSchema, input);
  await requirePermission(ctx, "companies", "update");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const access = await openSharePointOrRefuse(ctx);
  return refuseOnSharePointFailure(async () => {
    const clients = await findClientsFolder(access);
    const clientsPath = clients ? itemPathOf(clients) : null;
    if (!clients || clientsPath === null) throw new ConflictError("There is no " + access.clientsFolder.join(" › ") + " folder in SharePoint yet.");
    const found = await searchDriveItems(access, clients.id, query);
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const candidates = found.items
      .filter((item) => item.folder && item.id !== clients.id)
      .filter((item) => !item.parentReference?.driveId || item.parentReference.driveId === access.driveId)
      .filter((item) => words.every((word) => item.name.toLowerCase().includes(word)))
      .sort((a, b) => a.name.localeCompare(b.name));
    // The folder names of a path ("/drives/d/root:/Clients/Kopi" gives Clients and Kopi), decoded; null when the path cannot be read.
    const namesOf = (path: string | undefined): string[] | null => {
      const at = (path ?? "").indexOf("root:");
      if (at < 0) return null;
      try {
        return (path ?? "").slice(at + "root:".length).split("/").filter(Boolean).map((name) => decodeURIComponent(name));
      } catch {
        return null;
      }
    };
    const parents = new Map<string, DriveItem | null>();
    let reads = 0;
    // Set when a hit was left out only because too many parent folders would have had to be read.
    let unread = false;
    const placed: { item: DriveItem; above: string[] }[] = [];
    for (const item of candidates) {
      // Graph gave the hit's own path: the folders above it are in that path, and it is inside Clients when the path is.
      if (itemPathOf(item) !== null) {
        const above = namesOf(item.parentReference?.path);
        if (above && isInsideRoot(item, clients, clientsPath)) placed.push({ item, above });
        continue;
      }
      // Otherwise its parent folder is read (once per parent): the hit is inside Clients when the parent is Clients or inside it.
      const parentId = item.parentReference?.id;
      if (!parentId) continue;
      let parent: DriveItem | null | undefined = parentId === clients.id ? clients : parents.get(parentId);
      if (parent === undefined) {
        if (reads >= MAX_PARENT_READS) {
          unread = true;
          continue;
        }
        reads++;
        parent = await refuseOnSharePointFailure(() => getDriveItem(access, parentId));
        parents.set(parentId, parent);
      }
      if (!parent?.folder) continue;
      const above = namesOf(parent.parentReference?.path);
      if (above && (parent.id === clients.id || isInsideRoot(parent, clients, clientsPath))) placed.push({ item, above: [...above, parent.name] });
    }
    const truncated = found.truncated || unread || placed.length > MAX_HITS;
    const linked = await getScopedDb(ctx).companySharePointFolder.findFirst({
      where: { companyId, connectorId: access.connectorId, driveId: access.driveId },
      select: { folderItemId: true },
    });
    const label = await loadLibraryLabel(access);
    const hits: LibraryHit[] = placed.slice(0, MAX_HITS).map(({ item, above }) => ({
      id: item.id,
      name: item.name,
      linkable: true,
      linked: item.id === linked?.folderItemId,
      path: [label, ...above].join(" / "),
    }));
    return { hits, truncated };
  });
}
