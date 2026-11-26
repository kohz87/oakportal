import { lookupAll } from "@/server/connectors/lookup-all-addresses";
import { classifyAddress } from "@/server/connectors/classify-address";
import { resolveAllowedHost } from "@/server/connectors/assert-allowed-host";

// Score runs on this machine (127.0.0.1:8740), so an address that resolves only to loopback is allowed. Anything else
// goes through the connector rule (resolveAllowedHost, kind "http"), which checks every resolved address.
export async function assertScoreHost(url: URL): Promise<void> {
  const name = url.hostname.replace(/^\[(.*)\]$/, "$1");
  const port = Number(url.port) || (url.protocol === "https:" ? 443 : 80);
  const addresses = await lookupAll(name);
  if (addresses.every((address) => classifyAddress(address).kind === "loopback")) return;
  await resolveAllowedHost(name, { kind: "http", port });
}
