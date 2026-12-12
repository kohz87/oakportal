import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Static checks: these scan every source file, so a new action, route or envelope guard that breaks a rule fails the gate.
const ROOT = process.cwd();
function walk(dir: string, keep: (path: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" || name === "node_modules" ? [] : walk(path, keep);
    return keep(path) ? [path] : [];
  });
}
const rel = (path: string) => relative(ROOT, path).split("\\").join("/");
const read = (path: string) => readFileSync(path, "utf8");
const source = (path: string) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path);

// A server action that is meant to run without a signed-in person, or that checks the session its own way. Each has a reason.
const ACTION_EXCEPTIONS: Record<string, string> = {
  "src/app/(auth)/login/actions/sign-in-action.ts": "signs a person in, so there is no session yet",
  "src/app/(auth)/forgot-password/actions/request-reset-action.ts": "a signed-out person asks for a reset link",
  "src/app/(auth)/reset-password/actions/reset-password-action.ts": "a signed-out person uses a reset link",
  "src/app/(staff)/actions/sign-out-action.ts": "ends the session it reads from the cookie",
  "src/app/(staff)/actions/switch-workspace-action.ts": "reads the session itself and the service refuses a workspace the person is not in",
};

describe("server actions", () => {
  const actions = walk(join(ROOT, "src"), source).filter((path) => /^\s*["']use server["']/m.test(read(path).slice(0, 200)));

  it("finds the action files", () => {
    expect(actions.length).toBeGreaterThan(200);
  });

  it("every server action builds its context from the session (requireCtx) unless it is on the reasoned list", () => {
    const missing = actions.filter((path) => !/\brequireCtx\s*\(/.test(read(path)) && !(rel(path) in ACTION_EXCEPTIONS)).map(rel);
    expect(missing).toEqual([]);
  });

  it("the exceptions list has no stale entries", () => {
    for (const path of Object.keys(ACTION_EXCEPTIONS)) expect(actions.map(rel)).toContain(path);
  });

  it("no server action takes a workspace id or user id from the form to build its context", () => {
    const risky = actions.filter((path) => /makeSystemCtx|ctxForMembership\(\s*(formData|input)/.test(read(path))).map(rel);
    expect(risky).toEqual([]);
  });
});

describe("staff route handlers", () => {
  const routes = walk(join(ROOT, "src", "app", "(staff)"), (path) => path.endsWith("/route.ts"));
  const EXCEPTIONS: Record<string, string> = {
    "src/app/(staff)/company-scope/clear/route.ts": "clears a view cookie only, touches no data",
    "src/app/(staff)/setup/backup/import/upload/route.ts": "the handler checks origin, session and length before it reads the body",
    "src/app/(staff)/score/questions/export/csv/route.ts": "goes through askScoreExportResponse, which holds the session check",
    "src/app/(staff)/score/questions/export/markdown/route.ts": "goes through askScoreExportResponse, which holds the session check",
  };

  it("every staff route reads the signed-in context unless it is on the reasoned list", () => {
    expect(routes.length).toBeGreaterThan(15);
    const missing = routes.filter((path) => !/\brequireCtx\s*\(/.test(read(path)) && !(rel(path) in EXCEPTIONS)).map(rel);
    expect(missing).toEqual([]);
  });

  it("the delegated session checks really are in place", () => {
    expect(read(join(ROOT, "src/app/(staff)/score/questions/_lib/ask-score-export-response.ts"))).toMatch(/requireCtx|readSession/);
    expect(read(join(ROOT, "src/server/migration-import/upload/handle-oakcloud-upload.ts"))).toMatch(/readSession|requireCtx|assertOakcloudImportAccess/);
  });

  it("the exceptions list has no stale entries", () => {
    for (const path of Object.keys(EXCEPTIONS)) expect(routes.map(rel)).toContain(path);
  });
});

describe("e-signing envelope states", () => {
  const files = walk(join(ROOT, "src", "server", "esigning"), source);
  const calls = files.flatMap((path) => [...read(path).matchAll(/assertEnvelopeState\(\s*\w+,\s*([^,]+),/g)].map((m) => ({ path: rel(path), allowed: m[1]!.trim() })));

  it("a change to an envelope is allowed only on a draft or on a live (sent or in progress) envelope, never on a finished one", () => {
    expect(calls.length).toBeGreaterThanOrEqual(7);
    // One call also takes a completed envelope. It changes nothing on the envelope: it lifts the code lock of a signer who has
    // signed, so they can reach their files (anyone else is still refused there unless the envelope is live).
    const unlock = "src/server/esigning/unlock-recipient.ts";
    for (const call of calls) {
      if (call.path === unlock && call.allowed === "SIGNED_SIGNER_STATUSES") continue;
      expect(["LIVE_STATUSES", '["DRAFT"]'], call.path).toContain(call.allowed);
    }
    expect(read(join(ROOT, unlock))).toMatch(/status !== "SIGNED"\) assertEnvelopeState\(envelope, LIVE_STATUSES,/);
  });

  it("the live statuses are exactly Sent and In progress", () => {
    expect(read(join(ROOT, "src/server/esigning/live-statuses.ts"))).toMatch(/\["SENT", "IN_PROGRESS"\]/);
  });
});
