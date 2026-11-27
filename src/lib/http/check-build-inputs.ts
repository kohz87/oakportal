import { secureFromEnv } from "./secure-from-env";

// What the build sees of the three environment values that end up fixed in the built headers: log lines for the build output,
// and errors that stop the build (an APP_SURFACE that is neither staff nor public would silently build the staff headers).
// No imports beyond ./secure-from-env: next.config.ts loads this file at build time.
export function checkBuildInputs(env: Record<string, string | undefined>): { lines: string[]; errors: string[] } {
  const surface = env.APP_SURFACE ?? "";
  const errors: string[] = [];
  if (surface !== "" && surface !== "staff" && surface !== "public") {
    errors.push('APP_SURFACE must be "staff", "public" or empty at build time (it is "' + surface + '").');
  }
  const secure = secureFromEnv(env);
  const why = env.COOKIE_SECURE === "true" || env.COOKIE_SECURE === "false" ? "COOKIE_SECURE=" + env.COOKIE_SECURE : env.APP_URL ? "APP_URL is " + (secure ? "https" : "not https") : "COOKIE_SECURE and APP_URL are both empty";
  const lines = [
    "[oakportal build] surface=" + (surface === "public" ? "public" : "staff") + " (Referrer-Policy " + (surface === "public" ? "no-referrer, CORP same-origin" : "same-origin") + ")",
    "[oakportal build] HSTS " + (secure ? "ON" : "OFF") + " (" + why + ")",
    "[oakportal build] These headers are fixed at build time: build with the deploy .env values (APP_SURFACE, COOKIE_SECURE or APP_URL). See docs/DEPLOY.md.",
  ];
  if (!secure) lines.push("[oakportal build] WARNING: no Strict-Transport-Security header will be sent by this build. Ignore this for a local or LAN-only HTTP build.");
  return { lines, errors };
}
