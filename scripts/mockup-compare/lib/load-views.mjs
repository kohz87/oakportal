import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { HERE } from "./constants.mjs";

// Reads views.json. The optional VIEWS env var (comma list of view ids) limits the run, for a quick check.
export async function loadViews() {
  const list = JSON.parse(await readFile(join(HERE, "views.json"), "utf8"));
  if (!Array.isArray(list)) throw new Error("views.json must hold an array");
  const only = (process.env.VIEWS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return only.length > 0 ? list.filter((view) => only.includes(view.id)) : list;
}
