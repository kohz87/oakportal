// The folder names of the clients folder setting ("0. ZZ Client Files" or "Operations/Clients"), from the library's top folder down.
export function clientsFolderSegments(path: string): string[] {
  return path.split("/").map((part) => part.trim()).filter(Boolean);
}
