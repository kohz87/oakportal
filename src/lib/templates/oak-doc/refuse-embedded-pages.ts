import type JSZip from "jszip";
import { ValidationError } from "@/lib/errors";
import { holdsEmbeddedPage } from "./holds-embedded-page";
import { readZipBytes } from "./read-zip-bytes";

// Refuses a Word file that has a web page or another whole file embedded in its text (altChunk), in any part: LibreOffice opens it and loads
// whatever it points to, from the server's disk or from inside the network. The element counts whatever its relationship calls itself,
// because LibreOffice does not look at that either.
export async function refuseEmbeddedPages(zip: JSZip): Promise<void> {
  for (const name of Object.keys(zip.files).filter((entry) => /\.(xml|rels)$/i.test(entry))) {
    if (holdsEmbeddedPage(name, (await readZipBytes(zip, name)) ?? new Uint8Array())) {
      throw new ValidationError("This Word file has a web page or another file embedded in it, which cannot be used here. Open it in Word, save it there, and use the saved file.");
    }
  }
}
