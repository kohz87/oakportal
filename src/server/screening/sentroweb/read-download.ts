import { readdir, readFile, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import type { SentrowebTab } from "./session-types";
import { waitFor } from "./wait-for";

// The report the browser downloaded, once it no longer grows. The browser names it itself, because Sentroweb's name for it holds the account number. Null when it is no PDF.
export async function readDownload({ downloadDir, timeouts }: SentrowebTab, signal?: AbortSignal): Promise<Uint8Array | null> {
  let lastSize = -1;
  const path = await waitFor(
    async () => {
      const name = (await readdir(downloadDir)).find((one) => !one.endsWith(".crdownload"));
      if (!name) return null;
      const { size } = await stat(join(downloadDir, name));
      const isWhole = size > 0 && size === lastSize;
      lastSize = size;
      return isWhole ? join(downloadDir, name) : null;
    },
    { ms: timeouts.stepMs, signal, otherwise: "EVIDENCE_MISSING", searchSubmitted: true },
  );
  const bytes = await readFile(path);
  await rm(path, { force: true });
  return bytes.subarray(0, 4).toString("latin1") === "%PDF" ? new Uint8Array(bytes) : null;
}
