import type JSZip from "jszip";
import { ValidationError } from "@/lib/errors";
import { DOCX_LIMITS } from "./open-docx-zip";

type ZipStream = {
  on(event: "data", listener: (chunk: Uint8Array) => void): ZipStream;
  on(event: "error", listener: (error: Error) => void): ZipStream;
  on(event: "end", listener: () => void): ZipStream;
  pause(): ZipStream;
  resume(): ZipStream;
};

// The text of one part of a Word file, or undefined when it has none. The inflated size is counted as it streams and the read stops
// at 20 MB, whatever size the zip declared.
export async function readZipPart(zip: JSZip, name: string): Promise<string | undefined> {
  const entry = zip.file(name);
  if (!entry) return undefined;
  return new Promise<string>((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let size = 0;
    const stream = (entry as unknown as { internalStream(type: "uint8array"): ZipStream }).internalStream("uint8array");
    stream
      .on("data", (chunk: Uint8Array) => {
        size += chunk.length;
        if (size > DOCX_LIMITS.xmlPartBytes) {
          stream.pause();
          reject(new ValidationError("This Word file is too large or too complex to read safely."));
          return;
        }
        chunks.push(chunk);
      })
      .on("error", () => reject(new ValidationError("That file is not a readable Word document.")))
      .on("end", () => resolve(new TextDecoder().decode(Buffer.concat(chunks))))
      .resume();
  });
}
