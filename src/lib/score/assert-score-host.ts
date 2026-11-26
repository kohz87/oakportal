import { lookupAll } from "@/server/connectors/lookup-all-addresses";
import { classifyAddress } from "@/server/connectors/classify-address";
import { fieldError } from "@/server/connectors/connector-field-error";
import { resolveAllowedHost } from "@/server/connectors/assert-allowed-host";
import { isScoreLocalTarget } from "./is-score-local-target";

// Resolves the trigger host once and returns the vetted address, which the call must connect to (so a second lookup cannot
// answer differently). Score runs on this machine, but loopback is allowed only for 127.0.0.1, ::1 and localhost on Score's
// port (8740, or SCORE_LOCAL_PORTS). Every other address goes through the connector rule (resolveAllowedHost, kind "http"),
// which checks it by IP, so loopback behind some other name is refused.
export async function assertScoreHost(url: URL, env: Record<string, string | undefined> = process.env): Promise<string> {
  const name = url.hostname.replace(/^\[(.*)\]$/, "$1");
  const port = Number(url.port) || (url.protocol === "https:" ? 443 : 80);
  const addresses = await lookupAll(name);
  const local = isScoreLocalTarget(name, port, env);
  for (const address of addresses) {
    if (classifyAddress(address).kind === "loopback") {
      if (local) continue;
      throw fieldError("host", "This machine can be used for Score only as 127.0.0.1, localhost or ::1 on Score's port.");
    }
    if (local) throw fieldError("host", "localhost must resolve to this machine only.");
    await resolveAllowedHost(address, { kind: "http", port });
  }
  return addresses[0]!;
}
