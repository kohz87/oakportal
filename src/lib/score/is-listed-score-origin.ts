import { scoreTriggerOrigins } from "./score-trigger-origins";

// True when the URL is https and its origin is exactly one of the SCORE_TRIGGER_ORIGINS. Comparing the normalised origin
// (not a prefix or just the host) keeps a different port or scheme on the same host out.
export function isListedScoreOrigin(url: URL, env: Record<string, string | undefined>): boolean {
  return url.protocol === "https:" && scoreTriggerOrigins(env).includes(url.origin);
}
