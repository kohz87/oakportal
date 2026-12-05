const REPO_PATTERN = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
const OFF_VALUES = ["false", "0", "no", "off"];
const ON_VALUES = ["", "true", "1", "yes", "on"];
export const DEFAULT_UPDATE_REPO = "kohz87/oakportal";

export type UpdateSettings =
  | { on: true; repo: string; /** A line for the log when a setting looked wrong, else null. */ warning: string | null }
  | { on: false; reason: string; warning: string | null };

// UPDATE_CHECK_ENABLED (trimmed, any case): false, 0, no or off switches the check off; true, 1, yes, on or empty leave it on;
// any other value leaves it on with a warning. UPDATE_CHECK_REPO names the GitHub repository to look at (owner/name, empty =
// the default); one that is not owner/name, or whose name is "." or "..", makes the check off, with a warning.
export function readUpdateSettings(env: Record<string, string | undefined> = process.env): UpdateSettings {
  const raw = (env.UPDATE_CHECK_ENABLED ?? "").trim();
  const enabled = raw.toLowerCase();
  if (OFF_VALUES.includes(enabled)) return { on: false, reason: "UPDATE_CHECK_ENABLED=" + raw, warning: null };
  const repo = (env.UPDATE_CHECK_REPO ?? "").trim() || DEFAULT_UPDATE_REPO;
  const name = repo.split("/")[1];
  if (!REPO_PATTERN.test(repo) || name === "." || name === "..") {
    return { on: false, reason: "UPDATE_CHECK_REPO is not a GitHub owner/name", warning: "UPDATE_CHECK_REPO is not a GitHub owner/name, so update checks are off" };
  }
  const odd = ON_VALUES.includes(enabled) ? null : "UPDATE_CHECK_ENABLED has an unrecognised value; update checks stay on. Use true or false";
  return { on: true, repo, warning: odd };
}
