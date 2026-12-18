import { GraphError } from "@/lib/graph/graph-error";
import { graphJson } from "@/lib/graph/graph-json";
import type { OpenSharePoint } from "./open-sharepoint";

const FALLBACK = "Document library";

// The name shown for the library's top folder: "site – library" (the site's name and the library's name), whichever of the two Microsoft gives, or
// "Document library" when it gives neither. A refusal reading one of them is not an error here: the other one still names it.
// https://learn.microsoft.com/en-us/graph/api/site-get and https://learn.microsoft.com/en-us/graph/api/drive-get
export async function loadLibraryLabel(access: OpenSharePoint): Promise<string> {
  const readName = async (path: string): Promise<string | null> => {
    try {
      const found = await graphJson<{ displayName?: string; name?: string }>(access.token, path, { ...access.timing });
      return (found?.displayName ?? found?.name ?? "").trim() || null;
    } catch (err) {
      if (err instanceof GraphError) return null;
      throw err;
    }
  };
  const site = await readName("/sites/" + encodeURIComponent(access.siteId) + "?$select=displayName");
  const library = await readName("/drives/" + encodeURIComponent(access.driveId) + "?$select=name");
  const parts = [site, library].filter((part): part is string => part !== null);
  return parts.length === 0 ? FALLBACK : parts.join(" – ");
}
