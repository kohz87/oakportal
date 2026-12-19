// The rule AI and Microsoft 365 features use to choose one enabled connector of a type (other types still need a default), given oldest first: the default one (the first, if several
// are marked), else the only one. Two or more enabled connectors with none default give none, so no feature has to guess. Pure: it only chooses.
export function chooseEnabledConnector<T extends { isDefault: boolean }>(enabledOldestFirst: T[]): T | null {
  return enabledOldestFirst.find((candidate) => candidate.isDefault) ?? (enabledOldestFirst.length === 1 ? (enabledOldestFirst[0] ?? null) : null);
}
