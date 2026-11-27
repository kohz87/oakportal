import { pathToFileURL } from "node:url";
import { MOCK_FILE } from "./constants.mjs";

// The mockup is one static page; each view is a hash on it.
export function mockUrl(hash) {
  return pathToFileURL(MOCK_FILE).href + (hash || "");
}
