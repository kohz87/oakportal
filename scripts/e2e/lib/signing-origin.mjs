import { BASE_URL, PUBLIC_BASE } from "./config.mjs";

// The public surface when it answers, otherwise the staff process (it serves the signing pages too).
export async function signingOrigin() {
  const reply = await fetch(PUBLIC_BASE + "/verify/none", { redirect: "manual" }).catch(() => null);
  return reply && reply.status < 500 ? PUBLIC_BASE : BASE_URL;
}
