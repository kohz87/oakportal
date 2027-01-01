import puppeteer, { type Browser } from "puppeteer-core";
import { chromePath } from "@/lib/pdf/chrome-path";

const LAUNCH_ARGS = ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"];
// All the browser gets of the server's settings: no password, no address of the database.
const PASSED_ON = ["PATH", "HOME", "LANG", "LC_ALL", "TMPDIR", "TZ", "DISPLAY", "XDG_RUNTIME_DIR"];

// Starts the browser for a check.
export async function launchBrowser(): Promise<Browser> {
  const env = Object.fromEntries(PASSED_ON.flatMap((name) => (process.env[name] ? [[name, process.env[name]]] : [])));
  return puppeteer.launch({ executablePath: chromePath(), headless: true, args: LAUNCH_ARGS, env });
}
