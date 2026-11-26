// Runs Oakportal under a small Node HTTP server so the app sees the real socket address.
// Next.js only fills x-forwarded-for from the socket when the client did not send one, so a client-sent value would
// pass through. This server always overwrites x-oak-socket-ip with the socket address, and drops the forwarding
// headers unless TRUST_PROXY=true (set only when a reverse proxy in front of this process writes them).
import { createServer } from "node:http";
import next from "next";

const port = Number(process.env.PORT || 3100);
const hostname = process.env.BIND_HOST || "0.0.0.0";
const trustProxy = process.env.TRUST_PROXY === "true";

const app = next({ dev: false, dir: "." });
const handle = app.getRequestHandler();

function setTrustedHeaders(req) {
  const address = req.socket.remoteAddress;
  delete req.headers["x-oak-socket-ip"];
  if (address) req.headers["x-oak-socket-ip"] = address;
  if (!trustProxy) {
    delete req.headers["x-forwarded-for"];
    delete req.headers["x-real-ip"];
  }
}

await app.prepare();

createServer((req, res) => {
  setTrustedHeaders(req);
  handle(req, res);
}).listen(port, hostname, () => {
  console.log("Oakportal listening on " + hostname + ":" + port);
});
