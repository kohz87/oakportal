import { timingSafeEqual } from "node:crypto";
import { signSocketIp } from "./sign-socket-ip";
import { SOCKET_IP_HEADER, SOCKET_SIG_HEADER } from "./socket-headers";

// The socket address, but only when its signature checks out. Without server.mjs in front (npm run dev) a client could send
// the address header itself; with no valid signature the address is null, which counts as "not this machine".
export function trustedSocketIp(headers: Headers, secret: string | undefined): string | null {
  const ip = headers.get(SOCKET_IP_HEADER);
  const sig = headers.get(SOCKET_SIG_HEADER);
  if (!ip || !sig || !secret) return null;
  const expected = Buffer.from(signSocketIp(ip, secret));
  const given = Buffer.from(sig);
  return given.length === expected.length && timingSafeEqual(given, expected) ? ip : null;
}
