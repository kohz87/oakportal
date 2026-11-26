import { isLoopbackAddress } from "./is-loopback-address";

// The MCP server answers only from the machine itself, unless LAN access is switched on. A missing socket address
// (the server did not record one) is refused unless LAN access is on.
export function isSocketAllowed(socketIp: string | null, lanAllowed: boolean): boolean {
  if (lanAllowed) return true;
  return socketIp !== null && isLoopbackAddress(socketIp);
}
