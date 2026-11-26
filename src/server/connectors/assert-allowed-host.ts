import type { AllowedHostOptions } from "./address-class";
import { classifyAddress } from "./classify-address";
import { fieldError } from "./connector-field-error";
import { lookupAll } from "./lookup-all-addresses";
import { refusalFor } from "./refusal-for";

export type { AllowedHostOptions } from "./address-class";

// Ports an SMTP relay may use. Any other port is refused.
const SMTP_PORTS = new Set([25, 465, 587, 2525]);

// Resolves the host and returns the address to connect to, or throws when any resolved address is not allowed.
// HTTP connectors call public APIs: in production loopback, private and IPv4-mapped addresses are refused too.
// Outside production only loopback is allowed. SMTP relays may sit on the LAN or on localhost, so loopback and
// private addresses are allowed there, but only on the standard relay ports.
export async function resolveAllowedHost(host: string, options: AllowedHostOptions): Promise<string> {
  const name = host.trim().replace(/^\[(.*)\]$/, "$1");
  if (name === "") throw fieldError("host", "Enter the host.");
  if (options.kind === "smtp" && !SMTP_PORTS.has(options.port)) {
    throw fieldError("port", "Use port 25, 465, 587 or 2525 for SMTP.");
  }
  const addresses = await lookupAll(name);
  for (const address of addresses) {
    const refusal = refusalFor(classifyAddress(address), options);
    if (refusal) throw fieldError("host", refusal);
  }
  return addresses[0];
}
