import { lookupAll } from "@/server/connectors/lookup-all-addresses";
import { classifyAddress } from "@/server/connectors/classify-address";
import { fieldError } from "@/server/connectors/connector-field-error";
import { resolveAllowedHost } from "@/server/connectors/assert-allowed-host";
import { isCloudMetadataAddress } from "./is-cloud-metadata-address";
import { isListedScoreOrigin } from "./is-listed-score-origin";
import { isScoreLocalTarget } from "./is-score-local-target";

// Resolves the trigger host once and returns the vetted address, which the call must connect to (so a second lookup cannot
// answer differently). Score runs on this machine, but loopback is allowed only for 127.0.0.1, ::1 and localhost on Score's
// port (8740, or SCORE_LOCAL_PORTS). Every other address goes through the connector rule (resolveAllowedHost, kind "http"),
// which checks it by IP, so loopback behind some other name is refused. One exception: an https origin listed in
// SCORE_TRIGGER_ORIGINS (Score on the LAN) may also resolve to a private address (RFC1918 or ULA). Loopback, link-local,
// unspecified, multicast and IPv4-mapped addresses stay refused for it exactly as for any other address, and so does the known
// cloud IPv6 metadata address fd00:ec2::254 (it is inside the private range, so it is named in isCloudMetadataAddress).
export async function assertScoreHost(url: URL, env: Record<string, string | undefined> = process.env): Promise<string> {
  const name = url.hostname.replace(/^\[(.*)\]$/, "$1");
  const port = Number(url.port) || (url.protocol === "https:" ? 443 : 80);
  const addresses = await lookupAll(name);
  const local = isScoreLocalTarget(name, port, env);
  const listed = isListedScoreOrigin(url, env);
  for (const address of addresses) {
    const classified = classifyAddress(address);
    if (classified.kind === "loopback") {
      if (local) continue;
      throw fieldError("host", "This machine can be used for Score only as 127.0.0.1, localhost or ::1 on Score's port.");
    }
    if (local) throw fieldError("host", "localhost must resolve to this machine only.");
    if (listed && classified.kind === "private") {
      if (isCloudMetadataAddress(address)) throw fieldError("host", "Cloud metadata addresses are not allowed.");
      if (classified.mapped) throw fieldError("host", "IPv4-mapped IPv6 addresses are not allowed.");
      continue;
    }
    await resolveAllowedHost(address, { kind: "http", port });
  }
  return addresses[0]!;
}
