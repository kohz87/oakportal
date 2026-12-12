export interface TaskStageSegsProps {
  /** 1-based stage position, or null when the task has no current stage. */
  position: number | null;
  /** How many stages the task has. */
  total: number;
  completed: boolean;
  status: string;
}

const MAX_SEGMENTS = 8;
const HELD = ["PAUSED", "WAITING_ON_CLIENT"];

// The progress bar of the Stage column (mockup segs()): one segment per stage, at most eight. The label gives the true numbers.
export function TaskStageSegs({ position, total, completed, status }: TaskStageSegsProps) {
  if (total <= 0) return null;
  const shown = Math.min(total, MAX_SEGMENTS);
  const real = completed ? total : Math.min(Math.max(position ?? 0, 0), total);
  const reached = total > MAX_SEGMENTS ? Math.ceil((real * shown) / total) : real;
  const label = "Stage " + real + " of " + total;
  return (
    <span className="segs" role="img" aria-label={label}>
      {Array.from({ length: shown }, (_, index) => {
        const step = index + 1;
        let tone = "";
        if (completed || step < reached) tone = "d";
        else if (step === reached) tone = status === "FAILED" ? "c f" : HELD.includes(status) ? "c w" : "c";
        return <i key={step} className={tone} />;
      })}
    </span>
  );
}
