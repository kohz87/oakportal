import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { loadGraphMailSetup } from "./load-graph-mail-setup";
import { signInMailCache } from "./sign-in-mail-cache";

const CACHE_MS = 60_000;

// Whether the sign-in pages may say that email is on. Before sign-in there is no workspace and the answer must not depend on the typed
// address, so it is one answer for the install: MAIL_MODE=smtp is on; any other value that is set (outbox, or a wrong one) is off; unset is
// on when any active workspace has Microsoft 365 sending set up (a reset mail goes out through the person's oldest active workspace).
// The database part is kept in the process for 60 seconds, so anonymous page views do not each cost a query per workspace.
export async function readSignInMailOn(now: number = Date.now()): Promise<boolean> {
  const raw = (process.env.MAIL_MODE ?? "").trim().toLowerCase();
  if (raw === "smtp") return true;
  if (raw !== "") return false;
  const cached = signInMailCache.entry;
  if (cached && now - cached.at >= 0 && now - cached.at < CACHE_MS) return cached.on;
  let on = false;
  for (const workspaceId of await listActiveWorkspaceIds()) {
    if (await loadGraphMailSetup(makeSystemCtx(workspaceId, "Mail status", []))) {
      on = true;
      break;
    }
  }
  signInMailCache.entry = { on, at: now };
  return on;
}
