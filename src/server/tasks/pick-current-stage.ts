import type { TaskStageStatus } from "@/generated/prisma/client";

export type CurrentStageCandidate = { position: number; status: TaskStageStatus };

const OPEN: readonly string[] = ["NOT_STARTED", "WAITING", "IN_PROGRESS", "FAILED"];

// The first stage still open, in position order. When every stage is closed, the last stage.
export function pickCurrentStage<T extends CurrentStageCandidate>(stages: readonly T[]): T | null {
  const sorted = [...stages].sort((a, b) => a.position - b.position);
  const open = sorted.find((stage) => OPEN.includes(stage.status));
  if (open) return open;
  return sorted.length > 0 ? sorted[sorted.length - 1] ?? null : null;
}
