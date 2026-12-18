export type TaskShow = "open" | "done" | "all";

// Reads ?show= on the Tasks tab. Anything other than done or all (including no value) is the open view.
export function parseTaskShow(raw: string | undefined): TaskShow {
  if (raw === "done" || raw === "all") return raw;
  return "open";
}
