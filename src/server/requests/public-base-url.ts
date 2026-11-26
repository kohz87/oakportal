// The base URL client links are built on: APP_PUBLIC_URL (what clients can reach), else APP_URL. An empty value
// counts as unset. buildRequestLink refuses when neither is set.
export function publicBaseUrl(): string | undefined {
  return process.env.APP_PUBLIC_URL?.trim() || process.env.APP_URL?.trim() || undefined;
}
