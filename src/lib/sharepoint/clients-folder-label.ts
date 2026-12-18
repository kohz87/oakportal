import { clientsFolderSegments } from "./clients-folder-segments";

// The clients folder setting as people read it: "Operations › Clients".
export function clientsFolderLabel(path: string): string {
  return clientsFolderSegments(path).join(" › ");
}
