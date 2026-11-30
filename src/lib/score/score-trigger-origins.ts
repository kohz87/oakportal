import { parseScoreOrigin } from "./parse-score-origin";

// The origins listed in SCORE_TRIGGER_ORIGINS (comma separated exact https origins such as https://10.1.1.199:8741), normalised.
// Entries that are not plain https origins are skipped, so a typo can never widen what Score may reach (validateEnv reports
// them at start-up).
export function scoreTriggerOrigins(env: Record<string, string | undefined>): string[] {
  const out: string[] = [];
  for (const raw of (env.SCORE_TRIGGER_ORIGINS ?? "").split(",")) {
    const origin = parseScoreOrigin(raw);
    if (origin && !out.includes(origin)) out.push(origin);
  }
  return out;
}
