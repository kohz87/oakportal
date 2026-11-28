// Runs Oakportal under a small Node HTTP server so the app sees the real socket address.
// Next.js only fills x-forwarded-for from the socket when the client did not send one, so a client-sent value would
// pass through. This server removes any client-sent x-oak-socket-ip and x-oak-socket-sig and, when TRUST_PROXY is not
// true and SESSION_SECRET is set, adds the signed socket address. It drops the forwarding headers unless
// TRUST_PROXY=true (set only when a reverse proxy in front of this process writes them).
// Singapore time for anything that formats a date without naming a zone, even when started without the npm script.
process.env.TZ = process.env.TZ || "Asia/Singapore";
import { createServer } from "node:http";
import { createHmac } from "node:crypto";
import next from "next";
import nextEnv from "@next/env";

// Load .env here, before TRUST_PROXY and SESSION_SECRET are read (Next loads it only later, inside prepare()).
// This process always runs next({ dev: false }), so the production env files apply. @next/env keeps its first result, so
// a development load here would also be what Next itself reads later.
nextEnv.loadEnvConfig(".", false);

const port = Number(process.env.PORT || 3100);
const hostname = process.env.BIND_HOST || "0.0.0.0";
const trustProxy = process.env.TRUST_PROXY === "true";

// Next needs the real port and host: it fetches redirect targets of server actions from itself (default port 3000 otherwise).
const app = next({ dev: false, dir: ".", hostname: hostname === "0.0.0.0" ? "127.0.0.1" : hostname, port });
const handle = app.getRequestHandler();

function setTrustedHeaders(req) {
  const address = req.socket.remoteAddress;
  delete req.headers["x-oak-socket-ip"];
  delete req.headers["x-oak-socket-sig"];
  // Behind a proxy the socket is the proxy, not the client, so /mcp gets no socket address (it then answers only with MCP_ALLOW_LAN=true).
  // The address is signed (same recipe as src/server/mcp/auth/sign-socket-ip.ts) so a client cannot send it itself.
  if (address && !trustProxy && process.env.SESSION_SECRET) {
    const key = createHmac("sha256", process.env.SESSION_SECRET).update("oakportal-socket-ip").digest();
    req.headers["x-oak-socket-ip"] = address;
    req.headers["x-oak-socket-sig"] = createHmac("sha256", key).update(address).digest("hex");
  }
  if (!trustProxy) {
    delete req.headers["x-forwarded-for"];
    delete req.headers["x-real-ip"];
  }
}

await app.prepare();

const server = createServer((req, res) => {
  setTrustedHeaders(req);
  handle(req, res);
});
// The staff process takes large Oakcloud backup uploads and Node's default requestTimeout is 5 minutes, so it gets 4 hours.
// The public surface keeps the defaults.
if (process.env.APP_SURFACE !== "public") server.requestTimeout = 4 * 60 * 60 * 1000;
server.listen(port, hostname, () => {
  console.log("Oakportal listening on " + hostname + ":" + port);
});
