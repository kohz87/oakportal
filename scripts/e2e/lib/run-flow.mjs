import { results } from "./results.mjs";
import { shot } from "./shot.mjs";

// Runs one flow; a failure is recorded with a screenshot and the run carries on.
export async function runFlow(name, page, flow) {
  const started = Date.now();
  try {
    const detail = await flow(page);
    results.push({ flow: name, ok: true, detail: detail || "" });
    console.log("PASS " + name + " (" + (Date.now() - started) + " ms)" + (detail ? ": " + detail : ""));
  } catch (err) {
    const file = await shot(page, "fail-" + name);
    const detail = String(err && err.message ? err.message : err).split("\n")[0].slice(0, 300);
    results.push({ flow: name, ok: false, detail: detail + " [" + file + "]" });
    console.log("FAIL " + name + ": " + detail + " [" + file + "]");
  }
}
