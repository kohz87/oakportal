import { enterHandoff } from "./enter-handoff";
import { handoffUrl } from "./handoff-url";
import type { SelfSignTest } from "./self-sign-envelope";
import { tokenOf } from "./token-of";

// The browser after a successful hand-off: the link's token and the cookie pair it sends back.
export async function openSignSession(t: SelfSignTest, mode: "auto" | "hand" = "hand") {
  const url = await handoffUrl(t, mode);
  const res = await enterHandoff(url);
  return { token: tokenOf(url), cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "" };
}
