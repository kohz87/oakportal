import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ROOT } from "./config.mjs";

// Stops the run unless mail is in outbox mode (only the MAIL_MODE line is read, nothing else from .env).
export async function checkMailMode() {
  let mode = process.env.MAIL_MODE || "";
  if (!mode) {
    const env = await readFile(join(ROOT, ".env"), "utf8").catch(() => "");
    const line = env.split("\n").find((row) => row.startsWith("MAIL_MODE="));
    mode = line ? line.slice("MAIL_MODE=".length).replace(/["']/g, "").trim() : "outbox";
  }
  if (mode !== "outbox") throw new Error("MAIL_MODE is " + mode + ", not outbox: refusing to run");
}
