// Whether this service may bill the filing: nobody has yet, or it has itself (for another of its fee lines). If so the filing is its own from here on.
export function claimFiling(billed: Map<string, Set<string>>, filing: string, clientServiceId: string): boolean {
  const services = billed.get(filing);
  if (services) return services.has(clientServiceId);
  billed.set(filing, new Set([clientServiceId]));
  return true;
}
