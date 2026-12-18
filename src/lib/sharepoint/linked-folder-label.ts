import { clientsFolderSegments } from "./clients-folder-segments";

// A linked folder as people read it: from the clients folder down ("Clients › Group › ZZ Test"), taken from the folder's own web address, so a
// folder nested below the clients folder shows the folders between. A folder whose address does not go through the clients folder (linked
// before the setting, or elsewhere in the library) is shown by its name alone.
export function linkedFolderLabel(folder: { name: string; webUrl: string | null }, clientsFolder: string): string {
  const wanted = clientsFolderSegments(clientsFolder).map((part) => part.toLowerCase());
  let parts: string[];
  try {
    parts = new URL(folder.webUrl ?? "").pathname.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  } catch {
    return folder.name;
  }
  for (let at = parts.length - wanted.length - 1; at >= 0; at--) {
    if (wanted.every((part, index) => parts[at + index].toLowerCase() === part)) return parts.slice(at).join(" › ");
  }
  return folder.name;
}
