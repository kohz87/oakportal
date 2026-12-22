import { nameCheckRequestSchema, type NameCheckRequest } from "./name-check-request-schema";

// The check request from the body text, or null when it is not valid JSON of the right shape.
export function parseNameCheckRequest(text: string): NameCheckRequest | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = nameCheckRequestSchema.safeParse(body);
  return parsed.success ? parsed.data : null;
}
