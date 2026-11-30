// Known cloud metadata addresses that sit in ranges the LAN rule otherwise lets through. IPv4 metadata (169.254.169.254) is
// link-local and already refused; IPv6 has no such class, so AWS's fd00:ec2::254 (inside the private fc00::/7 range) is named
// here. Not a complete list of every cloud. The address is normalised through URL so any spelling of it matches.
const METADATA_ADDRESSES = new Set(["[fd00:ec2::254]"]);

export function isCloudMetadataAddress(address: string): boolean {
  try {
    return METADATA_ADDRESSES.has(new URL("http://[" + address + "]/").hostname);
  } catch {
    return false;
  }
}
