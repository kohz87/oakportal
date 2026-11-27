export type ProgressLike = { phase?: unknown; workspace?: unknown; module?: unknown; done?: unknown; total?: unknown };

const PHASES: Record<string, string> = {
  extract: "Reading the backup",
  migrate: "Moving the records",
  verify: "Checking the result",
};

// The line and percentage shown while a run is going. Anything missing reads as zero or as a plain phrase.
export function progressView(progress: unknown): { label: string; percent: number } {
  const value = (progress !== null && typeof progress === "object" ? progress : {}) as ProgressLike;
  const phase = typeof value.phase === "string" ? (PHASES[value.phase] ?? "Working") : "Working";
  const workspace = typeof value.workspace === "string" && value.workspace ? " · " + value.workspace : "";
  const moduleName = typeof value.module === "string" && value.module ? " · " + value.module : "";
  const done = typeof value.done === "number" ? value.done : 0;
  const total = typeof value.total === "number" ? value.total : 0;
  const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return { label: phase + workspace + moduleName, percent };
}
