import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { ROOT } from "./config.mjs";

// Finds the newest outbox mail sent to an address and returns the first /s/ signing link in it.
// Mail is in outbox mode, so each message is a text file in storage/outbox.
export async function readOutboxLink(email) {
  const dir = join(ROOT, "storage", "outbox");
  for (let attempt = 0; attempt < 20; attempt++) {
    const names = (await readdir(dir)).filter((name) => name.endsWith(".txt"));
    const dated = await Promise.all(names.map(async (name) => ({ name, at: (await stat(join(dir, name))).mtimeMs })));
    dated.sort((a, b) => b.at - a.at);
    for (const { name } of dated.slice(0, 40)) {
      const text = await readFile(join(dir, name), "utf8");
      if (!text.includes("To: " + email)) continue;
      const match = text.match(/https?:\/\/[^\s]+\/s\/[A-Za-z0-9_-]+/);
      if (match) return match[0];
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("No signing mail for " + email + " in the outbox");
}
