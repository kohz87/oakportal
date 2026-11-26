import type { AddressClass, AllowedHostOptions, ClassifiedAddress } from "./address-class";
import { isProduction } from "./is-production-env";
import { refused } from "./refused-message";

// Refused for every connector kind, in every environment.
const ALWAYS_REFUSED: readonly AddressClass[] = ["link-local", "unspecified", "multicast", "reserved"];

export function refusalFor(address: ClassifiedAddress, options: AllowedHostOptions): string | null {
  if (ALWAYS_REFUSED.includes(address.kind)) return refused(address.kind);
  if (options.kind === "http" && isProduction() && address.mapped) {
    return "IPv4-mapped IPv6 addresses are not allowed.";
  }
  if (address.kind === "public") return null;
  if (options.kind === "smtp") return null;
  if (address.kind === "loopback" && !isProduction()) return null;
  return refused(address.kind);
}
