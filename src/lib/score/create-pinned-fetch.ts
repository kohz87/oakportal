import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";

export const PINNED_RESPONSE_LIMIT_BYTES = 64 * 1024;

// A fetch-like POST that connects to the vetted IP address and ignores DNS for the host name. The URL keeps its name, so
// the Host header and the TLS server name are unchanged. It never follows redirects and keeps at most 64 KB of the answer.
export function createPinnedFetch(address: string, maxBytes: number = PINNED_RESPONSE_LIMIT_BYTES): typeof fetch {
  const family = isIP(address) === 6 ? 6 : 4;
  return (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const send = url.protocol === "https:" ? httpsRequest : httpRequest;
    return new Promise<Response>((resolve, reject) => {
      const req = send(
        {
          hostname: url.hostname.replace(/^\[(.*)\]$/, "$1"),
          port: url.port || undefined,
          path: url.pathname + url.search,
          method: init?.method ?? "GET",
          headers: init?.headers as Record<string, string>,
          agent: false, // no shared keep-alive pool: every call opens its own socket to the vetted address
          signal: init?.signal ?? undefined,
          lookup: ((_host: string, options: { all?: boolean }, done: (...args: unknown[]) => void) =>
            options.all ? done(null, [{ address, family }]) : done(null, address, family)) as never,
        },
        (res) => {
          const chunks: Buffer[] = [];
          let size = 0;
          const finish = () => {
            const status = res.statusCode ?? 502;
            const empty = size === 0 || status === 204 || status === 205 || status === 304;
            resolve(new Response(empty ? null : Buffer.concat(chunks), { status }));
          };
          res.on("data", (chunk: Buffer) => {
            chunks.push(chunk);
            size += chunk.length;
            if (size > maxBytes) {
              res.destroy();
              finish();
            }
          });
          res.on("end", finish);
          res.on("error", reject);
        },
      );
      req.on("error", reject);
      req.end(init?.body as string | undefined);
    });
  }) as typeof fetch;
}
