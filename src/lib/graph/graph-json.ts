import { graphRequest, type GraphRequestInit } from "./graph-request";

// A Graph call with JSON in and JSON out. An answer with no body (202, 204) gives undefined.
export async function graphJson<T = unknown>(token: string, path: string, init: GraphRequestInit = {}): Promise<T | undefined> {
  const res = await graphRequest(token, path, init);
  const text = await res.text();
  return text === "" ? undefined : (JSON.parse(text) as T);
}
