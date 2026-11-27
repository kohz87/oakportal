import { ProgressBar } from "@/components/ui";
import { progressView } from "../_lib/progress-view";

// What the running import or preview is doing. The page refreshes itself while this shows.
export function ImportProgressPanel({ progress }: { progress: unknown }) {
  const view = progressView(progress);
  return (
    <div className="stack">
      <ProgressBar value={view.percent} label={view.label} />
      <span className="s">{view.label}</span>
    </div>
  );
}
