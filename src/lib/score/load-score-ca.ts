import { readFileSync } from "node:fs";
import { ScoreCaError } from "./score-ca-error";

const cache = new Map<string, string>();

// Reads the PEM CA file once and keeps it for the life of the process. A failure is not cached, so fixing the file needs no
// restart. Only a file that holds a PEM certificate is accepted; what the error says never includes file content.
export function loadScoreCa(path: string): string {
  const cached = cache.get(path);
  if (cached !== undefined) return cached;
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    throw new ScoreCaError("The Score certificate file (" + path + ") could not be read. Check SCORE_CA_FILE.");
  }
  if (!text.includes("-----BEGIN CERTIFICATE-----")) {
    throw new ScoreCaError("The Score certificate file (" + path + ") does not hold a PEM certificate. Check SCORE_CA_FILE.");
  }
  cache.set(path, text);
  return text;
}
