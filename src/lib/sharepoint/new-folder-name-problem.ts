import { safeItemName } from "./safe-item-name";

// Why a typed folder name cannot be used as it is, or null when SharePoint takes it exactly as typed. A name SharePoint would change is refused
// rather than renamed, so the folder a person sees is the one made.
export function newFolderNameProblem(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return "Enter a name for the folder.";
  if (safeItemName(trimmed, "") !== trimmed) {
    return 'SharePoint does not accept that name. Leave out " * : < > ? / \\ |, double spaces, and a full stop at the start or end.';
  }
  return null;
}
