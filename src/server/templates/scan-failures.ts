// When each Word template file (by storage key and checksum) last failed to be read or scanned, so a bad file is not rescanned on every list view.
export const scanFailures = new Map<string, number>();
export const SCAN_FAILURE_MS = 5 * 60 * 1000;
