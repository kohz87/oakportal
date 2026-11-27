export interface TaskStageSegsProps {
  /** 1-based stage position, or null when the task has no current stage. */
  position: number | null;
  completed: boolean;
  status: string;
}

const SEGMENTS = 4;
const HELD = ["PAUSED", "WAITING_ON_CLIENT"];

// The four-segment progress bar of the Stage column (mockup segs()).
export function TaskStageSegs({ position, completed, status }: TaskStageSegsProps) {
  const reached = completed ? SEGMENTS : Math.min(Math.max(position ?? 0, 0), SEGMENTS);
  const label = "Stage " + reached + " of " + SEGMENTS;
  return (
    <span className="segs" role="img" aria-label={label}>
      {Array.from({ length: SEGMENTS }, (_, index) => {
        const step = index + 1;
        let tone = "";
        if (completed || step < reached) tone = "d";
        else if (step === reached) tone = status === "FAILED" ? "c f" : HELD.includes(status) ? "c w" : "c";
        return <i key={step} className={tone} />;
      })}
    </span>
  );
}
