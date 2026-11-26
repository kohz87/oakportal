import { isLoopbackAddress } from "./is-loopback-address";

// The MCP server answers only from the machine itself, unless LAN access is switched on. A missing socket address
// (the server did not record one) is refused unless LAN access is on. Behind a reverse proxy (TRUST_PROXY=true) the socket is
// always the proxy's loopback address, which says nothing about the real client, so /mcp is refused unless LAN access is on.
export function isSocketAllowed(socketIp: string | null, lanAllowed: boolean, behindProxy: boolean = false): boolean {
  if (lanAllowed) return true;
  if (behindProxy) return false;
  return socketIp !== null && isLoopbackAddress(socketIp);
}
