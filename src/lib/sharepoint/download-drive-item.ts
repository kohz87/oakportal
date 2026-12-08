import { GRAPH_TIMEOUT_MS } from "@/lib/graph/graph-constants";
import { GraphError } from "@/lib/graph/graph-error";
import { graphRequest } from "@/lib/graph/graph-request";
import { fetchWithRetry } from "@/lib/graph/fetch-with-retry";
import type { DriveAccess } from "./drive-access";
import { driveItemsPath } from "./drive-items-path";

// The bytes of a file. Graph answers /content with a 302 to a ready-made download address on a SharePoint host: that address needs no
// token and must not get one, so it is called without Authorization, and only when it is an https name (not an IP, no credentials). The body is read
// with a running count and given up on once it passes maxBytes, whatever the host declared.
// https://learn.microsoft.com/en-us/graph/api/driveitem-get-content
export async function downloadDriveItem(access: DriveAccess, itemId: string, maxBytes: number): Promise<Uint8Array> {
  const res = await graphRequest(access.token, driveItemsPath(access.driveId, itemId) + "/content", { ...access.timing, allowStatus: [302] });
  const location = res.headers.get("Location");
  await res.body?.cancel().catch(() => undefined);
  if (res.status !== 302 || !location) throw new GraphError(502, "Microsoft Graph gave no download address.");
  let target: URL;
  try {
    target = new URL(location);
  } catch {
    throw new GraphError(502, "Refused: not a valid download address.");
  }
  const isName = /[a-z]/i.test(target.hostname) && !target.hostname.includes(":") && target.hostname !== "localhost";
  if (target.protocol !== "https:" || target.username !== "" || target.password !== "" || !isName) {
    throw new GraphError(502, "Refused: the download address is not an https address.");
  }
  const file = await fetchWithRetry(() => fetch(target.href, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(access.timing?.timeoutMs ?? GRAPH_TIMEOUT_MS) }), { ...access.timing, method: "GET" });
  if (!file.ok) throw new GraphError(file.status);
  const declared = Number(file.headers.get("Content-Length") ?? "0");
  if (declared > maxBytes) {
    await file.body?.cancel().catch(() => undefined);
    throw new GraphError(413, "The file is larger than the limit.");
  }
  // Read piece by piece, counting, and stop as soon as the limit is passed: a host that sends no Content-Length is never read to the end.
  const reader = file.body?.getReader();
  if (!reader) return new Uint8Array(0);
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new GraphError(413, "The file is larger than the limit.");
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.byteLength;
  }
  return bytes;
}
