// Request headers for a provider that takes an API key as a bearer token. No key, no Authorization header.
export function bearerHeaders(apiKey: string): Record<string, string> {
  return apiKey ? { Accept: "application/json", Authorization: "Bearer " + apiKey } : { Accept: "application/json" };
}
