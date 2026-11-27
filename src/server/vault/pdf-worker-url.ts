import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// The pdf.js worker file as a file: address. When Next bundles pdf.js on the server, its default worker path points at
// a bundle folder that has no worker, and every PDF read fails; this address points at the real file in node_modules.
export function pdfWorkerUrl(): string {
  const file = join(process.cwd(), "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs");
  if (!existsSync(file)) throw new Error("pdf.js worker file not found: " + file);
  return pathToFileURL(file).href;
}
