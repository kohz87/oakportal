import { driveItemPath } from "./drive-item-path";
import { driveItemSchema, type DriveItem } from "./drive-item-schema";
import { GraphError } from "./graph-error";
import { graphRequest } from "./graph-request";

const MAX_PAGES = 50;

// The children of a folder (or the library root), following nextLink pages.
export async function listDriveChildren(token: string, driveId: string, segments: readonly string[] = []): Promise<DriveItem[]> {
  const items: DriveItem[] = [];
  let next: string | null = driveItemPath(driveId, segments, "/children") + "?$top=200";
  for (let page = 0; next && page < MAX_PAGES; page += 1) {
    const res = await graphRequest(token, next);
    const json = (await res.json()) as { value?: unknown; "@odata.nextLink"?: unknown };
    if (!Array.isArray(json.value)) throw new GraphError(502, "Unexpected children response from Microsoft Graph.");
    for (const entry of json.value) {
      const parsed = driveItemSchema.safeParse(entry);
      if (parsed.success) items.push(parsed.data);
    }
    next = typeof json["@odata.nextLink"] === "string" ? json["@odata.nextLink"] : null;
  }
  return items;
}
