// The rule every Microsoft 365 feature uses to choose one connector among a workspace's enabled ones (stored type SHAREPOINT), oldest first:
// the default one, else the only one. Two enabled connectors with none default give none, so no feature has to guess. Pure: it only chooses.
export function chooseMicrosoft365Connector<T extends { isDefault: boolean }>(enabledOldestFirst: T[]): T | null {
  return enabledOldestFirst.find((candidate) => candidate.isDefault) ?? (enabledOldestFirst.length === 1 ? (enabledOldestFirst[0] ?? null) : null);
}
