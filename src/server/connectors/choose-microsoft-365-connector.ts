import { chooseEnabledConnector } from "./choose-enabled-connector";

// The rule every Microsoft 365 feature uses to choose one connector among a workspace's enabled ones (stored type SHAREPOINT), oldest first:
// the default one, else the only one (the same rule as every connector type). Two enabled with none default give none.
export function chooseMicrosoft365Connector<T extends { isDefault: boolean }>(enabledOldestFirst: T[]): T | null {
  return chooseEnabledConnector(enabledOldestFirst);
}
