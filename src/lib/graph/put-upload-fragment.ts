import { GRAPH_TIMEOUT_MS } from "./graph-constants";
import { fetchWithRetry, type RetryOptions } from "./fetch-with-retry";
import { GraphError } from "./graph-error";
import { graphErrorCodeOf } from "./graph-error-code-of";

export interface UploadFragment {
  bytes: Uint8Array;
  /** Offset of the first byte, and the size of the whole file. */
  start: number;
  total: number;
}

export interface UploadFragmentResult {
  /** 202 while more is expected; 200 or 201 when the file is complete. */
  status: number;
  /** The answer's JSON (the driveItem when complete, or the next expected ranges); null when there is no body. */
  json: unknown;
}

// Sends one fragment to an upload-session address. These addresses are on SharePoint or OneDrive hosts, not Graph, and must be called
// WITHOUT an Authorization header, so no token is taken or sent here. The address must be https, a name (not an IP) and carry no
// credentials. Retries as the other calls do.
// https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession
export async function putUploadFragment(uploadUrl: string, fragment: UploadFragment, options: RetryOptions = {}): Promise<UploadFragmentResult> {
  let parsed: URL;
  try {
    parsed = new URL(uploadUrl);
  } catch {
    throw new GraphError(400, "Refused: not a valid upload address.");
  }
  const isName = /[a-z]/i.test(parsed.hostname) && !parsed.hostname.includes(":") && parsed.hostname !== "localhost";
  if (parsed.protocol !== "https:" || parsed.username !== "" || parsed.password !== "" || !isName) {
    throw new GraphError(400, "Refused: the upload address is not an https address.");
  }
  const end = fragment.start + fragment.bytes.byteLength - 1;
  const res = await fetchWithRetry(
    () =>
      fetch(parsed.href, {
        method: "PUT",
        headers: {
          "Content-Length": String(fragment.bytes.byteLength),
          "Content-Range": "bytes " + fragment.start + "-" + end + "/" + fragment.total,
        },
        body: new Uint8Array(fragment.bytes),
        redirect: "manual",
        signal: AbortSignal.timeout(GRAPH_TIMEOUT_MS),
      }),
    { ...options, method: "PUT" },
  );
  if (!res.ok) throw new GraphError(res.status, undefined, await graphErrorCodeOf(res));
  const text = await res.text();
  return { status: res.status, json: text === "" ? null : JSON.parse(text) };
}
