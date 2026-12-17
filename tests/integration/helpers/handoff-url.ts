import { startSignNow } from "@/server/esigning/start-sign-now";
import type { SelfSignTest } from "./self-sign-envelope";

// The hand-off address, as the staff page would get it.
export async function handoffUrl(t: SelfSignTest, mode: "auto" | "hand" = "hand"): Promise<string> {
  return (await startSignNow(t.staff.ctx, { envelopeId: t.envelopeId, mode })).url;
}
